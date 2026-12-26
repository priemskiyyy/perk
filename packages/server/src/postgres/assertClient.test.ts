import { PGlite } from "@electric-sql/pglite";
import { drizzle as openDrizzle } from "drizzle-orm/pglite";
import type { Transaction } from "kysely";
import { Kysely, PGliteDialect } from "kysely";
import { afterAll, describe, expect, test } from "vitest";

import { drizzle } from "src/postgres/drizzle";
import { kysely } from "src/postgres/kysely";
import { pglite } from "src/postgres/pglite";
import { prisma } from "src/postgres/prisma";
import type { AccessStore } from "src/types/AccessStore";
import type { PrismaQuery } from "src/types/PrismaQuery";

const lite = new PGlite();

const builder = new Kysely<object>({
  dialect: new PGliteDialect({ pglite: lite }),
});

afterAll(() => builder.destroy());

const askWith = <TTransaction>(
  store: AccessStore<TTransaction>,
  other: TTransaction,
) => store.change("ada", () => ({ sources: {}, told: null }), other);

const parse = <TTransaction>(): TTransaction => JSON.parse('{ "query": {} }');

describe("a transaction of another client", () => {
  test.each<[string, () => Promise<unknown>]>([
    ["PGlite", () => askWith(pglite({ db: lite }), parse())],
    [
      "Drizzle",
      () => askWith(drizzle({ db: openDrizzle({ client: lite }) }), parse()),
    ],
    [
      "Kysely",
      () => askWith(kysely({ db: builder }), parse<Transaction<object>>()),
    ],
    [
      "Prisma",
      () =>
        askWith(
          prisma<PrismaQuery>({ db: { ...parse(), $transaction: parse() } }),
          parse(),
        ),
    ],
  ])("is told in words by the store of %s", async (_, ask) => {
    await expect(ask()).rejects.toThrow("the same client");
  });
});
