import type { AccessRow } from "src/types/AccessRow";
import type { AccessStore } from "src/types/AccessStore";
import { parseRow } from "src/utils/internal/parseRow";

type UndoableTransaction = { undo: (() => unknown)[] };

const isUndoable = (value: unknown): value is UndoableTransaction =>
  typeof value === "object" &&
  value !== null &&
  "undo" in value &&
  Array.isArray(value.undo);

/**
 * Keeps access in memory, for tests and for trying it out. It takes part in
 * the transactions of `memory()` from `@priemskiyyy/relay/testing`.
 *
 * @example
 * ```ts
 * const perk = new PerkServer({ schema, plans, adapters, store: memory() });
 * ```
 */
export const memory = <TTransaction = unknown>(): AccessStore<TTransaction> => {
  const rows = new Map<string, string>();

  const read = (owner: string): AccessRow | null => {
    const text = rows.get(owner);

    return text === undefined ? null : parseRow(text);
  };

  const restore = (owner: string, text: string | undefined) => {
    if (text === undefined) {
      rows.delete(owner);

      return;
    }

    rows.set(owner, text);
  };

  return {
    get: async (owner) => read(owner),
    change: async (owner, change, transaction) => {
      const before = rows.get(owner);
      const text = JSON.stringify(change(read(owner)));

      rows.set(owner, text);

      if (isUndoable(transaction)) {
        transaction.undo.push(() => restore(owner, before));
      }

      return parseRow(text);
    },
    everyone: async function* () {
      yield* [...rows.keys()];
    },
    forget: async (owner) => {
      rows.delete(owner);
    },
  };
};
