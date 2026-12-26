import type { DrizzleQuery } from "src/types/DrizzleQuery";

/**
 * What the store needs of a Drizzle over PostgreSQL, whatever client is under
 * it.
 *
 * @example
 * ```ts
 * const db: DrizzleDatabase<Transaction> = drizzle({ client: pool });
 * ```
 */
export type DrizzleDatabase<TTransaction> = DrizzleQuery & {
  transaction: (
    run: (transaction: TTransaction) => Promise<void>,
  ) => Promise<unknown>;
};
