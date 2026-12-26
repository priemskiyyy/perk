/**
 * How a plan is sold at Paddle, Dodo Payments or Creem: the products that
 * bring it for as long as somebody pays, and those that are paid once and
 * bring it for ever.
 *
 * @example
 * ```ts
 * const premium: ShopPlan = { products: ["pro_month"], once: ["pro_life"] };
 * ```
 */
export type ShopPlan =
  | { readonly products: readonly string[]; readonly once?: readonly string[] }
  | { readonly products?: readonly string[]; readonly once: readonly string[] };
