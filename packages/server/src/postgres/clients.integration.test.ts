import { createWebhook } from "@priemskiyyy/dock/testing";
import { entitlement } from "@priemskiyyy/perk";
import { Relay } from "@priemskiyyy/relay";
import { schema as jobTables } from "@priemskiyyy/relay-postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { Both } from "src/postgres/openClients.fixture";
import { openClients } from "src/postgres/openClients.fixture";
import { openDatabase } from "src/postgres/openDatabase.fixture";
import { tables } from "src/postgres/tables";
import { testAccessStore } from "src/testing/testAccessStore";
import { PerkServer } from "src/utils/PerkServer";

const sql = await openDatabase("clients");
const { host, port } = sql.options;

const { clients, lite, close } = openClients(
  sql,
  `postgres://perk@${host}:${port}/clients`,
);

const clear = async () => {
  await sql.unsafe("truncate access, jobs");
  await lite.exec("truncate access, jobs");
};

beforeAll(async () => {
  await sql.unsafe(jobTables);
  await lite.exec(`${tables}; ${jobTables}`);
});

afterAll(close);

const sellOnce = async <TTransaction>({ access, jobs }: Both<TTransaction>) => {
  await clear();

  const shop = createMockAdapter({ plans: { premium: "pro" } });

  const perk = new PerkServer({
    schema: { quotes: entitlement() },
    plans: { free: { quotes: false }, premium: { quotes: true } },
    store: access,
    adapters: { web: shop.adapter },
  });

  const relay = new Relay({ store: jobs, jobs: { perk: perk.jobs } });
  const heard: string[] = [];

  const worker = relay.worker({
    perk: {
      changed: async ({ plan, kind }) => {
        heard.push(`${plan} ${kind}`);
      },
    },
  });

  shop.customers.set("ada", [{ plan: "premium", start: new Date() }]);

  const { sender, tell } = shop.adapter;

  const request = await createWebhook(sender, {
    ...tell("ada"),
    id: "evt_1",
    at: new Date(),
  });

  worker.start({ look: "20ms" });

  await relay.jobs.perk.web(request.clone());
  await relay.jobs.perk.web(request);

  try {
    await expect.poll(() => heard, { timeout: 5_000 }).not.toEqual([]);
  } finally {
    await worker.stop();
  }

  return {
    heard,
    answer: await perk.for({ type: "user", id: "ada" }).check("quotes"),
  };
};

const checkClient = <TTransaction>(name: string, both: Both<TTransaction>) => {
  testAccessStore({
    name: `${name} in the transactions of Relay,`,
    create: async () => {
      await clear();

      return { store: both.access, transaction: both.jobs.transaction };
    },
  });

  test(`${name}: a purchase is heard once, and opens the plan`, async () => {
    expect(await sellOnce(both)).toMatchObject({
      heard: ["premium opened"],
      answer: { access: "granted" },
    });
  });
};

describe("every client", () => {
  checkClient("postgres.js", clients.postgres);
  checkClient("pg", clients.pg);
  checkClient("PGlite", clients.pglite);
  checkClient("Drizzle over pg", clients["drizzle over pg"]);
  checkClient("Drizzle over postgres.js", clients["drizzle over postgres.js"]);
  checkClient("Drizzle over PGlite", clients["drizzle over PGlite"]);
  checkClient("Kysely with plugins", clients["kysely with plugins"]);
  checkClient("Prisma", clients.prisma);
});
