import type { AccessRow } from "src/types/AccessRow";

/**
 * Where access is kept: one row for each owner, in the same database as your
 * jobs. `change` holds the row, so two who change it at once do it one after
 * the other. It joins `transaction` when there is one, and otherwise makes its
 * own. `testAccessStore` says whether yours keeps all of this.
 *
 * @example
 * ```ts
 * const store: AccessStore<unknown> = memory();
 * ```
 */
export type AccessStore<TTransaction> = {
  get: (owner: string) => Promise<AccessRow | null>;
  change: (
    owner: string,
    change: (row: AccessRow | null) => AccessRow,
    transaction: TTransaction | null,
  ) => Promise<AccessRow>;
  everyone: () => AsyncIterable<string>;
  forget: (owner: string) => Promise<void>;
};
