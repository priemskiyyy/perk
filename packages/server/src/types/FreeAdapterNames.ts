import type { TAKEN_NAMES } from "src/utils/constants/names";

type Taken =
  "perk-server has a call or a word of this name already. Give the adapter another one.";

/**
 * Refuses an adapter with a name that is a call of `relay.jobs.perk` already,
 * because one of the two would hide the other.
 *
 * @example
 * ```ts
 * type Adapters = FreeAdapterNames<{ look: ServerEntitlementAdapter }>; // does not fit
 * ```
 */
export type FreeAdapterNames<TAdapters> = {
  readonly [TName in keyof TAdapters]: TName extends keyof typeof TAKEN_NAMES
    ? Taken
    : TAdapters[TName];
};
