import type { RevenueCatWebEntitlementInfoLike } from "src/types/RevenueCatWebEntitlementInfoLike";

/**
 * The fields of purchases-js's `CustomerInfo` the adapter reads: which
 * entitlements are active, every entitlement's record, and `requestDate`,
 * when RevenueCat's backend produced it.
 *
 * @example
 * ```ts
 * const info: RevenueCatWebCustomerInfoLike = await Purchases.getSharedInstance().getCustomerInfo();
 * ```
 */
export type RevenueCatWebCustomerInfoLike<
  TEntitlementInfo extends RevenueCatWebEntitlementInfoLike =
    RevenueCatWebEntitlementInfoLike,
> = {
  readonly entitlements: {
    readonly active: { readonly [identifier: string]: TEntitlementInfo };
    readonly all: { readonly [identifier: string]: TEntitlementInfo };
  };
  readonly requestDate: Date;
};
