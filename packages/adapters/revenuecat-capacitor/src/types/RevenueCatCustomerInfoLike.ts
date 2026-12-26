import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";

/**
 * The fields of RevenueCat's `CustomerInfo` the adapter reads: which
 * entitlements are active, every entitlement's record, the Trusted
 * Entitlements verdict, and `requestDate`, when RevenueCat's backend produced
 * it, cached or not.
 *
 * @example
 * ```ts
 * const { customerInfo }: { customerInfo: RevenueCatCustomerInfoLike } = await Purchases.getCustomerInfo();
 * ```
 */
export type RevenueCatCustomerInfoLike<
  TEntitlementInfo extends RevenueCatEntitlementInfoLike =
    RevenueCatEntitlementInfoLike,
> = {
  readonly entitlements: {
    readonly active: { readonly [identifier: string]: TEntitlementInfo };
    readonly all: { readonly [identifier: string]: TEntitlementInfo };
    readonly verification: string;
  };
  readonly requestDate: string;
};
