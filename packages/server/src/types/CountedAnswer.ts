import type { LimitAmount } from "@priemskiyyy/perk";

import type { NotIncludedAnswer } from "src/types/NotIncludedAnswer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { UnknownAnswer } from "src/types/UnknownAnswer";

/**
 * Whether there is room for one more, when somebody has `used` so many.
 *
 * @example
 * ```ts
 * const answer: CountedAnswer = await perk
 *   .for(ada)
 *   .check("widgets", { used: 3 });
 * ```
 */
export type CountedAnswer<
  TPlan extends string = string,
  TSource extends string = string,
> =
  | {
      readonly access: "granted";
      readonly limit: LimitAmount;
      readonly used: number;
      readonly left: LimitAmount;
      readonly from: OpenPlan<TPlan, TSource> | null;
      readonly plans: readonly TPlan[];
    }
  | NotIncludedAnswer<TPlan, TSource>
  | {
      readonly access: "denied";
      readonly because: "limit";
      readonly limit: number;
      readonly used: number;
      readonly plans: readonly TPlan[];
    }
  | UnknownAnswer;
