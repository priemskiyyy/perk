import type { Driver } from "@priemskiyyy/relay-postgres";
import { postgres as createJobs } from "@priemskiyyy/relay-postgres";
import type { TransactionSql } from "postgres";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { openDatabase } from "src/postgres/openDatabase.fixture";
import { postgres } from "src/postgres/postgres";
import { tables } from "src/postgres/tables";
import { testAccessStore } from "src/testing/testAccessStore";
import type { AccessRow } from "src/types/AccessRow";

type Database = Awaited<ReturnType<typeof openDatabase>>;

const opened: { sql: Database | null } = { sql: null };

const getDatabase = (): Database => {
  if (opened.sql === null) {
    throw new Error("The database is not open.");
  }

  return opened.sql;
};

const createDriver = (sql: Database): Driver<TransactionSql> => ({
  query: async (text, values, transaction) => [
    ...(await (transaction ?? sql).unsafe(text, values)),
  ],
  transaction: async (run) => {
    const { value } = await sql.begin(async (transaction) => ({
      value: await run(transaction),
    }));

    return value;
  },
});

const row: AccessRow = {
  sources: { web: { held: [], asked: 1, sold: "a" } },
  told: null,
};

beforeAll(async () => {
  opened.sql = await openDatabase("stores");
});

afterAll(async () => {
  await opened.sql?.end();
});

const createFixture =
  (create: (sql: Database) => ReturnType<typeof postgres<TransactionSql>>) =>
  async () => {
    const sql = getDatabase();

    await sql.unsafe("truncate access");

    return {
      store: create(sql),
      transaction: createDriver(sql).transaction,
    };
  };

testAccessStore({
  name: "postgres.js",
  create: createFixture((sql) => postgres({ store: createJobs({ sql }) })),
});

testAccessStore({
  name: "postgres with a driver of yours",
  create: createFixture((sql) =>
    postgres({ store: createJobs({ driver: createDriver(sql) }) }),
  ),
});

describe("postgres", () => {
  test("the table can be made again, and nothing is lost", async () => {
    const sql = getDatabase();
    const store = postgres({ store: createJobs({ sql }) });

    await store.change("ada", () => row, null);
    await sql.unsafe(tables);

    expect(await store.get("ada")).toEqual(row);
  });

  test("whoever is forgotten while somebody else changes them is not half there", async () => {
    const store = postgres({ store: createJobs({ sql: getDatabase() }) });

    await Promise.all(
      Array.from({ length: 40 }, async (_, index) => {
        if (index % 4 === 0) {
          return store.forget("eve");
        }

        return store.change("eve", () => row, null);
      }),
    );

    await store.change("eve", () => row, null);

    expect(await store.get("eve")).toEqual(row);
  });

  test("a change of two in one transaction waits for the other one", async () => {
    const sql = getDatabase();
    const store = postgres({ store: createJobs({ sql }) });
    const order: string[] = [];

    const { second } = await sql.begin(async (transaction) => {
      await store.change("bob", () => row, transaction);

      const second = store.change(
        "bob",
        (before) => {
          order.push(`second sees ${before?.sources["web"]?.asked}`);

          return row;
        },
        null,
      );

      await transaction`select pg_sleep(0.1)`;
      order.push("first is done");

      return { second };
    });

    await second;

    expect(order).toEqual(["first is done", "second sees 1"]);
  });
});
