import { askPg } from "src/postgres/askPg";
import { createPostgresStore } from "src/postgres/createPostgresStore";
import { createTransaction } from "src/postgres/createTransaction";
import type { AccessStore } from "src/types/AccessStore";
import type { PgliteDatabase } from "src/types/PgliteDatabase";
import type { PgQuery } from "src/types/PgQuery";

/**
 * Keeps access in the table `access` of a PGlite, which is a PostgreSQL in
 * your own process. Give it the same one as `pglite` of
 * `@priemskiyyy/relay-postgres/pglite`.
 *
 * @example
 * ```ts
 * const store = pglite({ db: new PGlite("./data") });
 * ```
 */
export const pglite = <TTransaction extends PgQuery>({
  db,
}: {
  db: PgliteDatabase<TTransaction>;
}): AccessStore<TTransaction> =>
  createPostgresStore<TTransaction>({
    query: (text, values, transaction) =>
      askPg(transaction ?? db, text, values),
    transaction: createTransaction((run) => db.transaction(run)),
  });
