import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { AnswerOf } from "src/types/AnswerOf";
import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";

/**
 * Everything at once. `plans` is what they have, the strongest first, and
 * `was` what they had, the latest first. `missing` are the shops that never
 * answered about them, or not since you changed what is sold there. After
 * `refresh()` it also has those that did not answer just now.
 *
 * @example
 * ```ts
 * const { features, plans, was }: Answer = await perk.for(ada).state();
 * ```
 */
export type Answer<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TPlan extends string = string,
  TSource extends string = string,
> = {
  readonly features: {
    readonly [TName in keyof TSchema]: AnswerOf<TSchema[TName], TPlan, TSource>;
  };
  readonly plans: readonly OpenPlan<TPlan, TSource>[];
  readonly was: readonly PastPlan<TPlan, TSource>[];
  readonly missing: readonly TSource[];
};
