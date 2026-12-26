import type { PgQuery } from "src/types/PgQuery";

/**
 * What the store needs of a PGlite.
 *
 * @example
 * ```ts
 * const db: PgliteDatabase<Transaction> = new PGlite("./data");
 * ```
 */
export type PgliteDatabase<TTransaction> = PgQuery & {
  transaction: (
    run: (transaction: TTransaction) => Promise<void>,
  ) => Promise<unknown>;
};
