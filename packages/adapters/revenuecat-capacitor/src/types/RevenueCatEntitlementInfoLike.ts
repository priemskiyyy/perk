/**
 * The fields of RevenueCat's `PurchasesEntitlementInfo` the adapter reads.
 * Everything else about the entitlement stays on the native record.
 *
 * @example
 * ```ts
 * const info: RevenueCatEntitlementInfoLike = { isActive: true, expirationDateMillis: null };
 * ```
 */
export type RevenueCatEntitlementInfoLike = {
  readonly isActive: boolean;
  readonly expirationDateMillis: number | null;
};
