/**
 * The field of Stripe's `Entitlements.ActiveEntitlement` the adapter reads:
 * `lookup_key`, the feature's own key, which is the entitlement's key in
 * Perk's schema. The feature, id and mode stay on the native record.
 *
 * @example
 * ```ts
 * const entitlement: StripeActiveEntitlementLike = { lookup_key: "premium" };
 * ```
 */
export type StripeActiveEntitlementLike = {
  readonly lookup_key: string;
};
