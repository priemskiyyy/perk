import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";

/**
 * What to do before a checkout, so nobody pays twice.
 *
 * - `no`: go on and sell it.
 * - `yes`: they have it already, and `from` says where.
 * - `another`: they pay for another plan. Change that one there, and sell no
 *   second one here.
 * - `paused`: they paused a plan of their own, and it comes back by itself on
 *   the day `was.returns`. Let them resume that one, at the page of `manage`.
 * - `unknown`: a shop did not answer. Sell nothing now.
 *
 * @example
 * ```ts
 * const { status }: Owns = await perk.for(ada).owns("studio");
 * ```
 */
export type Owns<
  TPlan extends string = string,
  TSource extends string = string,
> =
  | { readonly status: "no" }
  | { readonly status: "yes"; readonly from: OpenPlan<TPlan, TSource> }
  | { readonly status: "another"; readonly from: OpenPlan<TPlan, TSource> }
  | { readonly status: "paused"; readonly was: PastPlan<TPlan, TSource> }
  | { readonly status: "unknown" };
