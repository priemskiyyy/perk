import { createPostgresStore } from "src/postgres/createPostgresStore";
import { createSqlDriver } from "src/postgres/createSqlDriver";
import type { AccessStore } from "src/types/AccessStore";
import type { Driver } from "src/types/Driver";
import type { SqlClient } from "src/types/SqlClient";
import type { SqlQuery } from "src/types/SqlQuery";

/**
 * Keeps access in the table `access` of your PostgreSQL, in the same database
 * as your jobs. `sql` is the client of postgres.js or of Bun, and `driver` is
 * for any other one. The table is in `tables`.
 *
 * @example
 * ```ts
 * import postgresjs from "postgres";
 *
 * const store = postgres({ sql: postgresjs(process.env.DATABASE_URL) });
 * ```
 */
export function postgres<TTransaction>(options: {
  driver: Driver<TTransaction>;
}): AccessStore<TTransaction>;

export function postgres<TTransaction extends SqlQuery>(options: {
  sql: SqlClient<TTransaction>;
}): AccessStore<TTransaction>;

export function postgres<TTransaction extends SqlQuery>(
  options: { sql: SqlClient<TTransaction> } | { driver: Driver<TTransaction> },
): AccessStore<TTransaction> {
  if ("driver" in options) {
    return createPostgresStore(options.driver);
  }

  return createPostgresStore(createSqlDriver(options.sql));
}
