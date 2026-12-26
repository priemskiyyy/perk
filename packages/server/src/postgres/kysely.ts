import type { Kysely, Transaction } from "kysely";
import { CompiledQuery } from "kysely";

import { assertClient } from "src/postgres/assertClient";
import { createPostgresStore } from "src/postgres/createPostgresStore";
import type { AccessStore } from "src/types/AccessStore";

/**
 * Keeps access in the table `access`, with your Kysely over PostgreSQL. Give
 * it the same one as `kysely` of `@priemskiyyy/relay-postgres/kysely`: both
 * save in one transaction. Your plugins do not touch this table.
 *
 * @example
 * ```ts
 * const store = kysely({ db: new Kysely<Database>({ dialect }) });
 * ```
 */
export const kysely = <TDatabase>({
  db,
}: {
  db: Kysely<TDatabase>;
}): AccessStore<Transaction<TDatabase>> =>
  createPostgresStore<Transaction<TDatabase>>({
    query: async (text, values, transaction) => {
      const client = transaction ?? db;

      assertClient(client, "executeQuery");

      const { rows } = await client
        .withoutPlugins()
        .executeQuery<object>(CompiledQuery.raw(text, values));

      return rows.map((row) => ({ ...row }));
    },
    transaction: (run) => db.transaction().execute(run),
  });
