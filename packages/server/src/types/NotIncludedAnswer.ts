import type { PastPlan } from "src/types/PastPlan";

/**
 * None of their plans has it. `plans` are those that would open it, and `was`
 * is what they had before.
 *
 * @example
 * ```ts
 * const getOffer = ({ plans, was }: NotIncludedAnswer) =>
 *   was?.because === "payment" ? "a new card" : plans[0];
 * ```
 */
export type NotIncludedAnswer<
  TPlan extends string = string,
  TSource extends string = string,
> = {
  readonly access: "denied";
  readonly because: "plan";
  readonly plans: readonly TPlan[];
  readonly was: PastPlan<TPlan, TSource> | null;
};
