/**
 * How a plan is sold at Lemon Squeezy: the variants that bring it for as long
 * as somebody pays, and those that are paid once and bring it for ever. A
 * subscription there is an order, too, so say here which is which.
 *
 * @example
 * ```ts
 * const premium: LemonSqueezyPlan = { variants: ["101"], once: ["103"] };
 * ```
 */
export type LemonSqueezyPlan =
  | { readonly variants: readonly string[]; readonly once?: readonly string[] }
  | { readonly variants?: readonly string[]; readonly once: readonly string[] };
