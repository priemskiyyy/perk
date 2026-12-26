import type { SourceFacts } from "src/types/SourceFacts";
import type { ToldState } from "src/types/ToldState";

/**
 * Everything that is kept about one owner: the facts of each shop, and what
 * `changed` has heard so far, or `null` before the first time. What the facts
 * open is worked out at every question, so new plans need no migration.
 *
 * @example
 * ```ts
 * const row: AccessRow = { sources: {}, told: null };
 * ```
 */
export type AccessRow = {
  readonly sources: { readonly [source: string]: SourceFacts };
  readonly told: { readonly [plan: string]: ToldState } | null;
};
