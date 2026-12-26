import type { SQL } from "drizzle-orm";

/**
 * How a Drizzle over PostgreSQL takes a question, in a transaction, too.
 *
 * @example
 * ```ts
 * const ping = async (db: DrizzleQuery) => db.execute(sql`select 1`);
 * ```
 */
export type DrizzleQuery = {
  execute: (query: SQL) => PromiseLike<object[] | { rows: object[] }>;
};
