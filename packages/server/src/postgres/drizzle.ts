import { assertClient } from "src/postgres/assertClient";
import { createDrizzleQuery } from "src/postgres/createDrizzleQuery";
import { createPostgresStore } from "src/postgres/createPostgresStore";
import { createTransaction } from "src/postgres/createTransaction";
import type { AccessStore } from "src/types/AccessStore";
import type { DrizzleDatabase } from "src/types/DrizzleDatabase";
import type { DrizzleQuery } from "src/types/DrizzleQuery";

/**
 * Keeps access in the table `access`, with your Drizzle over PostgreSQL. Give
 * it the same one as `drizzle` of `@priemskiyyy/relay-postgres/drizzle`: both
 * save in one transaction.
 *
 * @example
 * ```ts
 * import { drizzle as createDatabase } from "drizzle-orm/node-postgres";
 *
 * const store = drizzle({ db: createDatabase({ client: pool }) });
 * ```
 */
export const drizzle = <TTransaction extends DrizzleQuery>({
  db,
}: {
  db: DrizzleDatabase<TTransaction>;
}): AccessStore<TTransaction> =>
  createPostgresStore<TTransaction>({
    query: async (text, values, transaction) => {
      const client = transaction ?? db;

      assertClient(client, "execute");

      const answer = await client.execute(createDrizzleQuery(text, values));
      const rows = Array.isArray(answer) ? answer : answer.rows;

      return rows.map((row) => ({ ...row }));
    },
    transaction: createTransaction((run) => db.transaction(run)),
  });
