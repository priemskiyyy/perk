import type { LimitAmount } from "@priemskiyyy/perk";

import type { NotIncludedAnswer } from "src/types/NotIncludedAnswer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { UnknownAnswer } from "src/types/UnknownAnswer";

/**
 * How many somebody may have. `plans` are those that would give more.
 *
 * @example
 * ```ts
 * const answer: LimitAnswer = await perk.for(ada).check("widgets");
 * ```
 */
export type LimitAnswer<
  TPlan extends string = string,
  TSource extends string = string,
> =
  | {
      readonly access: "granted";
      readonly limit: LimitAmount;
      readonly from: OpenPlan<TPlan, TSource> | null;
      readonly plans: readonly TPlan[];
    }
  | NotIncludedAnswer<TPlan, TSource>
  | UnknownAnswer;
