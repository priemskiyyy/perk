import type { RevenueCatWebCustomerInfoLike } from "src/types/RevenueCatWebCustomerInfoLike";
import type { RevenueCatWebEntitlementInfoLike } from "src/types/RevenueCatWebEntitlementInfoLike";
import type { RevenueCatWebLike } from "src/types/RevenueCatWebLike";

/**
 * Options for `revenuecatWeb()`: the purchases-js `Purchases` class, which
 * the application configures. The adapter never configures it.
 *
 * @example
 * ```ts
 * revenuecatWeb({ sdk: Purchases });
 * ```
 */
export type RevenueCatWebAdapterOptions<
  TSdk extends RevenueCatWebLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatWebCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatWebEntitlementInfoLike,
> = {
  sdk: TSdk &
    RevenueCatWebLike<
      TCustomerInfo & RevenueCatWebCustomerInfoLike<TEntitlementInfo>
    >;
};
