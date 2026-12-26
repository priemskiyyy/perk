import type { NotIncludedAnswer } from "src/types/NotIncludedAnswer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { UnknownAnswer } from "src/types/UnknownAnswer";

/**
 * Whether somebody has an entitlement. `from` is `null` when everybody has it.
 *
 * @example
 * ```ts
 * const answer: EntitlementAnswer = await perk.for(ada).check("allQuotes");
 * ```
 */
export type EntitlementAnswer<
  TPlan extends string = string,
  TSource extends string = string,
> =
  | {
      readonly access: "granted";
      readonly from: OpenPlan<TPlan, TSource> | null;
    }
  | NotIncludedAnswer<TPlan, TSource>
  | UnknownAnswer;
