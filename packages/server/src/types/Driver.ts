import type { Row } from "src/types/Row";

/**
 * What the store needs of a database client. For one that `postgres()` does
 * not take as `sql`, write these two. One that you wrote for Relay fits.
 *
 * @example
 * ```ts
 * const driver: Driver<Client> = {
 *   query: async (text, values, transaction) =>
 *     (await (transaction ?? client).run(text, values)).rows,
 *   transaction: (run) => client.transaction(run),
 * };
 * ```
 */
export type Driver<TTransaction> = {
  /** Asks one question with `$1`, `$2` in it, in this transaction or in none. */
  query: (
    text: string,
    values: (string | number | null)[],
    transaction: TTransaction | null,
  ) => Promise<Row[]>;
  /** Commits when `run` is done, and rolls back when it throws. */
  transaction: <TValue>(
    run: (transaction: TTransaction) => Promise<TValue>,
  ) => Promise<TValue>;
};
