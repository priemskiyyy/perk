import type {
  EntitlementKey,
  EntitlementSchema,
  LimitKey,
} from "@priemskiyyy/perk";

import type { WithoutCount } from "src/types/internal/WithoutCount";

/**
 * Answers with the no, or with `null` for whoever may. A limit needs to know
 * how many there are already, and an entitlement takes nothing.
 *
 * @example
 * ```ts
 * const no = await need(request, "widgets", { used: await countWidgets() });
 *
 * if (no !== null) {
 *   return no;
 * }
 * ```
 */
export type WebNeed<TSchema extends EntitlementSchema> = {
  (
    request: Request,
    feature: EntitlementKey<TSchema>,
  ): Promise<Response | null>;
  <TFeature extends keyof TSchema & string>(
    request: Request,
    feature: WithoutCount<TSchema, TFeature>,
  ): Promise<Response | null>;
  (
    request: Request,
    feature: LimitKey<TSchema>,
    counted: { used: number },
  ): Promise<Response | null>;
};
