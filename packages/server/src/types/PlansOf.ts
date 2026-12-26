import type { PaidPlan } from "src/types/PaidPlan";
import type { PlanValue } from "src/types/PlanValue";
import type { PlanValues } from "src/types/PlanValues";

/**
 * Which plan brings what. `free` is for everybody and names the whole schema.
 * The others name only what is better, and what they include.
 *
 * @example
 * ```ts
 * const plans = {
 *   free: { allQuotes: false, widgets: 1 },
 *   premium: { allQuotes: true, widgets: 5 },
 *   studio: { includes: ["premium"], widgets: "unlimited" },
 * };
 * ```
 */
export type PlansOf<TSchema, TPlans> = {
  readonly free: PlanValues<TSchema>;
} & {
  readonly [TPlan in PaidPlan<TPlans>]: {
    readonly includes?: readonly Exclude<PaidPlan<TPlans>, TPlan>[];
  } & {
    readonly [
      TName in Exclude<keyof TPlans[TPlan], "includes">
    ]: TName extends keyof TSchema
      ? PlanValue<TSchema[TName]>
      : "The schema has no entitlement or limit of this name";
  };
};
