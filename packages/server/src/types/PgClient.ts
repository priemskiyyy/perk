import type { PgQuery } from "src/types/PgQuery";

type Listen = (event: "error", listener: (error: Error) => void) => unknown;

/**
 * One connection out of a pool of pg. Inside a transaction, it is the
 * transaction.
 *
 * @example
 * ```ts
 * const client: PgClient = await new Pool({ connectionString }).connect();
 * ```
 */
export type PgClient = PgQuery & {
  on: Listen;
  off: Listen;
  release: (isBroken?: boolean) => void;
};
