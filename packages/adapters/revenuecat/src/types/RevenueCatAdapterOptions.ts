import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";
import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";
import type { RevenueCatLike } from "src/types/RevenueCatLike";

/**
 * Options for `revenuecat()`: the `Purchases` class the application already
 * configured. The adapter never configures it.
 *
 * @example
 * ```ts
 * revenuecat({ sdk: Purchases });
 * ```
 */
export type RevenueCatAdapterOptions<
  TSdk extends RevenueCatLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
> = {
  sdk: TSdk &
    RevenueCatLike<
      TCustomerInfo & RevenueCatCustomerInfoLike<TEntitlementInfo>
    >;
};
