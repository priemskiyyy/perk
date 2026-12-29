import { Relay } from "@priemskiyyy/relay";
import {
  postgres as createJobs,
  schema as jobTables,
} from "@priemskiyyy/relay-postgres";
import { expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { openDatabase } from "src/postgres/openDatabase.fixture";
import { postgres } from "src/postgres/postgres";
import { perk } from "src/shop.fixture";

const HOURS = 5;

test("a silent shop has one look waiting for a new customer, hour after hour, and no purchase is lost", async () => {
  const sql = await openDatabase("outage");

  await sql.unsafe(jobTables);

  const { phone, web } = perk.options.adapters;
  const shop = createMockAdapter({ plans: phone.plans, like: phone });
  const other = createMockAdapter({ plans: web.plans, like: web });
  const heard: string[] = [];

  const jobs = createJobs({ sql });

  const relay = new Relay({
    store: jobs,
    jobs: {
      perk: perk.with({
        store: postgres({ store: jobs }),
        adapters: { phone: shop.adapter, web: other.adapter },
        onTrouble: () => {},
      }).jobs,
    },
  });

  const worker = relay.worker(
    {
      perk: {
        changed: async ({ owner, plan, kind }) => {
          heard.push(`${owner.id}: ${plan} ${kind}`);
        },
      },
    },
    { onError: () => {} },
  );

  const passTime = async () => {
    await sql`update jobs set run_at = now() where state = 'WAITING'`;
    await worker.drain();
  };

  const listWaiting = async () => {
    const rows = await sql<
      { key: string }[]
    >`select key from jobs where state = 'WAITING' and task = 'perk.later' order by key`;

    return rows.map(({ key }) => key);
  };

  shop.status = "down";
  other.status = "down";
  shop.customers.set("ada", [{ plan: "premium", start: new Date() }]);

  for (let webhook = 0; webhook < 3; webhook += 1) {
    await relay.jobs.perk.look({ type: "user", id: "ada" });
    await worker.drain();
  }

  await expect
    .poll(
      async () => {
        await passTime();

        return listWaiting();
      },
      { timeout: 20_000, interval: 1 },
    )
    .toEqual(["newcomer:phone:ada", "newcomer:web:ada"]);

  for (let hour = 0; hour < HOURS; hour += 1) {
    const before = shop.reads.length;

    await passTime();
    expect(await listWaiting()).toEqual([
      "newcomer:phone:ada",
      "newcomer:web:ada",
    ]);
    expect(shop.reads).toHaveLength(before + 1);
  }

  expect(heard).toEqual([]);
  shop.status = "up";
  other.status = "up";
  await passTime();
  await passTime();

  expect(heard).toEqual(["ada: premium opened"]);
  expect(await listWaiting()).toEqual([]);
  expect(await relay.jobs.perk.failed()).toEqual([]);

  await sql.end();
}, 30_000);
