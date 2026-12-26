/**
 * The names of the plans that somebody can have, which is all but `free`.
 *
 * @example
 * ```ts
 * type Plan = PaidPlan<typeof plans>; // "premium" | "studio"
 * ```
 */
export type PaidPlan<TPlans> = Exclude<keyof TPlans & string, "free">;
