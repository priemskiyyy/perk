/**
 * How a plan is sold at Stripe: each product that brings it.
 *
 * @example
 * ```ts
 * const premium: StripePlan = { products: ["prod_1"] };
 * ```
 */
export type StripePlan = { readonly products: readonly string[] };
