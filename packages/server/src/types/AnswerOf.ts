import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { LimitAnswer } from "src/types/LimitAnswer";

/**
 * The answer for one definition of a schema.
 *
 * @example
 * ```ts
 * type Widgets = AnswerOf<LimitDefinition, "premium", "web">;
 * ```
 */
export type AnswerOf<
  TDefinition,
  TPlan extends string = string,
  TSource extends string = string,
> = TDefinition extends { readonly kind: "limit" }
  ? LimitAnswer<TPlan, TSource>
  : EntitlementAnswer<TPlan, TSource>;
