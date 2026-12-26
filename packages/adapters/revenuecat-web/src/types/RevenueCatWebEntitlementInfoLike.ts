/**
 * The fields of purchases-js's `EntitlementInfo` the adapter reads.
 * Everything else about the entitlement stays on the native record.
 *
 * @example
 * ```ts
 * const info: RevenueCatWebEntitlementInfoLike = { isActive: true, expirationDate: null };
 * ```
 */
export type RevenueCatWebEntitlementInfoLike = {
  readonly isActive: boolean;
  readonly expirationDate: Date | null;
};
