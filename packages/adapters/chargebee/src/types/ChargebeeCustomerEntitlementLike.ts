/**
 * The fields of Chargebee's `CustomerEntitlement` the adapter reads: the
 * feature it belongs to and whether it is enabled. `value` and `name`, the
 * entitlement level, stay on the native record.
 *
 * @example
 * ```ts
 * const entitlement: ChargebeeCustomerEntitlementLike = { feature_id: "premium", is_enabled: true };
 * ```
 */
export type ChargebeeCustomerEntitlementLike = {
  readonly feature_id?: string;
  readonly is_enabled: boolean;
};
