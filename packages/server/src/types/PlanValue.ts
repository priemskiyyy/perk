import type { LimitAmount } from "@priemskiyyy/perk";

/**
 * What a plan says about one name of the schema: yes or no for an
 * `entitlement()`, and how many for a `limit()`.
 *
 * @example
 * ```ts
 * type Widgets = PlanValue<LimitDefinition>; // number | "unlimited"
 * ```
 */
export type PlanValue<TDefinition> = TDefinition extends {
  readonly kind: "limit";
}
  ? LimitAmount
  : boolean;
