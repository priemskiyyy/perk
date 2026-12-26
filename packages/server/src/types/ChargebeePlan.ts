/**
 * How a plan is sold at Chargebee: the item prices that bring it, or the ids
 * of plans on a site with the older catalog.
 *
 * @example
 * ```ts
 * const premium: ChargebeePlan = { prices: ["pro-USD-Monthly"] };
 * ```
 */
export type ChargebeePlan = { readonly prices: readonly string[] };
