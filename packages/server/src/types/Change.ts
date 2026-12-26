import type { OpenPlan } from "src/types/OpenPlan";
import type { Owner } from "src/types/Owner";
import type { PastPlan } from "src/types/PastPlan";

/**
 * What `changed` hears, once for each change.
 *
 * - `opened`: they have the plan now.
 * - `found`: they had it before your server began to look. Send no welcome
 *   letter.
 * - `trouble`: their card was declined, and they are still in.
 * - `recovered`: the trouble is over.
 * - `closed`: they are out, and `was` says why. It is `null` when nothing
 *   ended: you took a gift back, or the purchase moved to somebody else.
 *
 * Changes of one owner come one after the other, but one whose handler failed
 * runs again later, after newer ones. Ask `perk.for(change.owner)` before you
 * copy the state somewhere.
 *
 * It is about a plan, however it came. Whoever buys a plan that includes
 * another one opens both, and `from.plan` is the one that they bought. Compare
 * the two before you write a letter, or it comes twice.
 *
 * @example
 * ```ts
 * const isWelcome = (change: Change) =>
 *   change.kind === "opened" && change.from.plan === change.plan;
 * ```
 */
export type Change<
  TType extends string = string,
  TPlan extends string = string,
  TSource extends string = string,
> = {
  readonly owner: Owner<TType>;
  readonly plan: TPlan;
} & (
  | { readonly kind: "opened"; readonly from: OpenPlan<TPlan, TSource> }
  | { readonly kind: "found"; readonly from: OpenPlan<TPlan, TSource> }
  | { readonly kind: "trouble"; readonly from: OpenPlan<TPlan, TSource> }
  | { readonly kind: "recovered"; readonly from: OpenPlan<TPlan, TSource> }
  | {
      readonly kind: "closed";
      readonly was: PastPlan<TPlan, TSource> | null;
    }
);
