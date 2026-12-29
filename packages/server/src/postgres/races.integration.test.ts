import { createWebhook } from "@priemskiyyy/dock/testing";
import { randomUUID } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import {
  postgres as createJobs,
  schema as jobTables,
} from "@priemskiyyy/relay-postgres";
import { expect, test } from "vitest";

import { createFakePolar } from "src/adapters/fakePolar.fixture";
import { createFakeRevenueCat } from "src/adapters/fakeRevenueCat.fixture";
import { polar } from "src/adapters/polar";
import { revenuecat } from "src/adapters/revenuecat";
import { openDatabase } from "src/postgres/openDatabase.fixture";
import { postgres } from "src/postgres/postgres";
import type { Owner } from "src/types/Owner";
import { DAY } from "src/utils/constants/time";
import { PerkServer } from "src/utils/PerkServer";

const PEOPLE = 60;
const ROUNDS = 6;
const WORKERS = 4;

const webhook = { secrets: ["whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"] };

const createOwner = (id: string): Owner<"user"> => ({ type: "user", id });

test("everybody changes at two shops at once, each webhook comes twice, and nothing is lost or told twice", async () => {
  const sql = await openDatabase("races");

  await sql.unsafe(jobTables);
  await sql.unsafe(
    "create table heard (number serial, owner text, plan text, kind text)",
  );

  const shops = { phone: createFakeRevenueCat(), web: createFakePolar() };

  const adapters = {
    phone: revenuecat({
      apiKey: "sk_test",
      webhook,
      plans: { premium: "pro", studio: null },
      fetch: shops.phone.client,
    }),
    web: polar({
      sdk: shops.web.client,
      webhook,
      plans: {
        premium: null,
        studio: { benefit: "ben_1", products: ["prod_1"] },
      },
    }),
  };

  const jobs = createJobs({ sql });

  const perk = new PerkServer({
    schema: { quotes: entitlement(), export: entitlement() },
    plans: {
      free: { quotes: false, export: false },
      premium: { quotes: true },
      studio: { includes: ["premium"], export: true },
    },
    store: postgres({ store: jobs }),
    adapters,
  });

  const relay = new Relay({
    store: jobs,
    jobs: { perk: perk.jobs },
  });

  const workers = Array.from({ length: WORKERS }, () => {
    const worker = relay.worker({
      perk: {
        changed: async ({ owner, plan, kind }) => {
          await sql`insert into heard (owner, plan, kind) values (${owner.id}, ${plan}, ${kind})`;
        },
      },
    });

    worker.start({ look: "20ms" });

    return worker;
  });

  const people = Array.from({ length: PEOPLE }, (_, index) => `user_${index}`);
  const isOpen = { phone: new Set<string>(), web: new Set<string>() };

  const change = async (source: "phone" | "web", owner: string) => {
    const now = Date.now();
    const isPaid = Math.random() < 0.5;

    shops[source].lives.set(owner, {
      state: isPaid ? "paid" : "ended",
      start: new Date(now),
      end: new Date(now + (isPaid ? 30 : -1) * DAY),
    });
    isOpen[source][isPaid ? "add" : "delete"](owner);

    const { sender, tell } = adapters[source];

    const request = await createWebhook(sender, {
      ...tell(owner),
      id: randomUUID(),
      at: new Date(now),
    });

    const responses = [
      await relay.jobs.perk[source](request.clone()),
      await relay.jobs.perk[source](request),
    ];

    expect(responses.map(({ status }) => status)).toEqual([200, 200]);

    if (Math.random() < 0.3) {
      await perk.for(createOwner(owner)).refresh();
    }
  };

  await Promise.all(
    people.map(async (owner) => {
      for (let round = 0; round < ROUNDS; round += 1) {
        await Promise.all([change("phone", owner), change("web", owner)]);
        await wait(Math.random() * 60);
      }
    }),
  );

  await expect
    .poll(
      async () => {
        const [due] = await sql<
          { count: number }[]
        >`select count(*)::int as count from jobs where state <> 'DONE' and run_at <= now()`;

        return due?.count;
      },
      { timeout: 30_000, interval: 200 },
    )
    .toBe(0);

  await Promise.all(workers.map((worker) => worker.stop()));

  const heard = await sql<
    { owner: string; plan: string; kind: string }[]
  >`select owner, plan, kind from heard order by number`;

  const countDoors = (owner: string, plan: string) => {
    const kinds = heard
      .filter((one) => one.owner === owner && one.plan === plan)
      .map(({ kind }) => kind);

    const closed = kinds.filter((kind) => kind === "closed").length;

    return kinds.length - 2 * closed;
  };

  const found = await Promise.all(
    people.map(async (owner) => {
      const { features } = await perk.for(createOwner(owner)).state();

      return {
        owner,
        quotes: features.quotes.access,
        export: features.export.access,
        premium: countDoors(owner, "premium"),
        studio: countDoors(owner, "studio"),
      };
    }),
  );

  expect(found).toEqual(
    people.map((owner) => {
      const hasStudio = isOpen.web.has(owner);
      const hasPremium = hasStudio || isOpen.phone.has(owner);

      return {
        owner,
        quotes: hasPremium ? "granted" : "denied",
        export: hasStudio ? "granted" : "denied",
        premium: hasPremium ? 1 : 0,
        studio: hasStudio ? 1 : 0,
      };
    }),
  );
  expect(await relay.jobs.perk.failed()).toEqual([]);

  await sql.end();
}, 60_000);
