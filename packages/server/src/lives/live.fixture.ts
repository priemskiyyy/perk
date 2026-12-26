import { createWebhook } from "@priemskiyyy/dock/testing";
import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";

import { createFakeAdapters } from "src/adapters/fakeAdapters.fixture";
import { createRandom } from "src/lives/createRandom.fixture";
import { createSubscriber } from "src/lives/createSubscriber.fixture";
import { createWitness } from "src/lives/createWitness.fixture";
import type { Change } from "src/types/Change";
import type { Owner } from "src/types/Owner";
import { createAnswer } from "src/utils/internal/createAnswer";
import { createContext } from "src/utils/internal/createContext";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

type ShopName = keyof ReturnType<typeof createFakeAdapters>["shops"];

const HOURS = 45 * 24;
const SHARE_OF_WEBHOOKS = 0.67;
const HOURS_AFTER_OUTAGE = 3;
const SHARE_OF_LONG_OUTAGES = 0.15;

const PAIRS: readonly (readonly [ShopName, ShopName])[] = [
  ["revenuecat", "polar"],
  ["adapty", "stripe"],
  ["revenuecat", "stripe"],
  ["adapty", "polar"],
  ["revenuecat", "paddle"],
  ["adapty", "lemonsqueezy"],
  ["revenuecat", "dodopayments"],
  ["adapty", "creem"],
  ["revenuecat", "chargebee"],
];

const WITHOUT_FOREVER: readonly ShopName[] = ["stripe", "chargebee"];

const ada: Owner<"user"> = { type: "user", id: "ada" };

const isOpening = ({ kind }: Change) => kind === "opened" || kind === "found";

const isDoor = (change: Change) =>
  isOpening(change) || change.kind === "closed";

export const live = async (seed: number) => {
  const random = createRandom(seed);
  const { shops, adapters } = createFakeAdapters();
  const [phone, web] = PAIRS[seed % PAIRS.length] ?? ["revenuecat", "polar"];
  const sold = { phone: adapters[phone], web: adapters[web] };
  const jobs = createJobs();
  const changes: Change[] = [];

  const perk = new PerkServer({
    schema: { all: entitlement() },
    plans: { free: { all: false }, premium: { all: true } },
    store: memory<MemoryTransaction>(),
    now: jobs.now,
    adapters: sold,
    onTrouble: () => {},
  });

  const relay = new Relay({ store: jobs, jobs: { perk: perk.jobs } });

  const worker = relay.worker(
    {
      perk: {
        changed: async (change) => {
          changes.push(change);
        },
      },
    },
    { onError: () => {} },
  );

  const isNobodyAsking = seed % 4 === 3;
  const { rules } = createContext(perk.options);

  const people = (["phone", "web"] satisfies (keyof typeof sold)[]).map(
    (source) => {
      const name = source === "phone" ? phone : web;
      const shop = shops[name];

      return {
        source,
        shop,
        subscriber: createSubscriber(shop, {
          random,
          hasForever: !WITHOUT_FOREVER.includes(name),
        }),
        witness: createWitness(source, shop),
        webhooks: new Set<number>(),
        outage: {
          left: seed % 5 === 0 ? 3 : 0,
          last: Number.NEGATIVE_INFINITY,
          silent: 0,
        },
      };
    },
  );

  type Person = (typeof people)[number];

  const passOutage = ({ outage }: Person, hour: number) => {
    if (outage.left > 0) {
      outage.left -= 1;
    } else if (random() < 0.01) {
      outage.left =
        random() < SHARE_OF_LONG_OUTAGES
          ? 24 + Math.floor(random() * 72)
          : 1 + Math.floor(random() * 8);
    }

    if (outage.left > 0) {
      outage.last = hour;
    }

    return outage.left > 0;
  };

  const passHour = async (
    person: Person,
    { hour, at }: { hour: number; at: number },
  ) => {
    const { source, shop, subscriber, webhooks } = person;

    shop.isDown = passOutage(person, hour);

    if (subscriber.passHour(at) && random() < SHARE_OF_WEBHOOKS) {
      webhooks.add(hour + Math.floor(random() * 3));
    }

    if (!webhooks.has(hour)) {
      return;
    }

    const { sender, tell } = sold[source];

    const request = await createWebhook(sender, {
      ...tell("ada"),
      id: `${source}-${hour}`,
      at: new Date(at),
    });

    await relay.jobs.perk[source](request);
  };

  const readAnswer = async (now: number) => {
    if (!isNobodyAsking) {
      return perk.for(ada).state();
    }

    const row = await perk.options.store.get("ada");

    return row === null ? null : createAnswer([row], { now, rules });
  };

  const findForgotten = (
    { source, outage }: Person,
    { missing, hour }: { missing: readonly string[]; hour: number },
  ) => {
    outage.silent = missing.includes(source) ? outage.silent + 1 : 0;

    return outage.silent > HOURS_AFTER_OUTAGE &&
      hour - outage.last > HOURS_AFTER_OUTAGE
      ? `${source} is back, and nobody asked it for ${outage.silent} hours`
      : null;
  };

  const findWrong = async (hour: number) => {
    const now = await jobs.now();
    const answer = await readAnswer(now);

    if (answer === null) {
      return null;
    }

    for (const person of people) {
      const { subscriber, witness, outage } = person;
      const forgotten = findForgotten(person, { ...answer, hour });

      if (forgotten !== null) {
        return forgotten;
      }

      const isOpen = subscriber.isOpen(now);
      const seen = { isOpen, hour, now, outage: outage.last };
      const wrong = witness.see(answer, seen);

      if (wrong !== null) {
        return wrong;
      }
    }

    const { access } = answer.features.all;
    const closed = answer.missing.length > 0 ? "unknown" : "denied";
    const expected = answer.plans.length > 0 ? "granted" : closed;

    return access === expected ? null : `${access}, not ${expected}`;
  };

  for (let hour = 0; hour < HOURS; hour += 1) {
    const at = await jobs.now();

    for (const person of people) {
      await passHour(person, { hour, at });
    }

    await jobs.advanceTo("1h", () => worker.drain());

    const wrong = await findWrong(hour);

    if (wrong !== null) {
      return `${phone} and ${web}, hour ${hour}: ${wrong}`;
    }
  }

  const doors = changes.filter(isDoor);

  if (doors.some((change, index) => isOpening(change) !== (index % 2 === 0))) {
    return `told ${doors.map(({ kind }) => kind).join()}`;
  }

  return null;
};
