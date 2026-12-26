import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { perk } from "src/shop.fixture";
import { DAY } from "src/utils/constants/time";
import { memory } from "src/utils/memory";

const PEOPLE = 150;

const createCrowd = async () => {
  const jobs = createJobs();
  const { phone, web } = perk.options.adapters;
  const shop = createMockAdapter({ plans: web.plans, like: web });
  const asked: string[] = [];

  const server = perk.with({
    now: jobs.now,
    store: memory<MemoryTransaction>(),
    adapters: {
      phone,
      web: {
        ...shop.adapter,
        read: async (owner, now) => {
          asked.push(owner);

          return shop.adapter.read(owner, now);
        },
      },
    },
  });

  const relay = new Relay({ store: jobs, jobs: { perk: server.jobs } });
  const worker = relay.worker({ perk: { changed: async () => {} } });
  const start = await jobs.now();

  const owners = Array.from(
    { length: PEOPLE },
    (_, index) => `user_${index}`,
  ).sort();

  for (const id of owners) {
    shop.customers.set(id, [
      {
        plan: "premium",
        start: new Date(start),
        end: new Date(start + 30 * DAY),
      },
    ]);
    await server.for({ type: "user", id }).check("allQuotes");
  }

  asked.length = 0;

  return { jobs, relay, worker, asked, owners };
};

describe("a look at everybody", () => {
  test("leaves the shop room for whoever comes meanwhile", async () => {
    const { jobs, relay, worker, asked, owners } = await createCrowd();

    await relay.jobs.perk.again();
    await worker.drain();
    expect(asked).toHaveLength(60);

    await jobs.advanceTo("1m", () => worker.drain());
    expect(asked).toHaveLength(120);

    await jobs.advanceTo("1m", () => worker.drain());
    expect(asked).toHaveLength(PEOPLE);
    expect(new Set(asked)).toEqual(new Set(owners));
  });

  test("asks nobody twice when the next one begins before it is over", async () => {
    const { jobs, relay, worker, asked, owners } = await createCrowd();

    await relay.jobs.perk.again();
    await worker.drain();
    asked.length = 0;

    await relay.jobs.perk.again();
    await worker.drain();
    await jobs.advanceTo("10m", () => worker.drain());

    const waiting = owners.filter(
      (owner) => asked.filter((one) => one === owner).length === 1,
    );

    expect(waiting).toHaveLength(PEOPLE);
  });
});
