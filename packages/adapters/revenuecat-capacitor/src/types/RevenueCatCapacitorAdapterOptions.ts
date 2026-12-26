import type { RevenueCatCapacitorLike } from "src/types/RevenueCatCapacitorLike";
import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";
import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";

/**
 * Options for `revenuecatCapacitor()`: the `Purchases` plugin the application
 * already configured. The adapter never configures it.
 *
 * @example
 * ```ts
 * revenuecatCapacitor({ sdk: Purchases });
 * ```
 */
export type RevenueCatCapacitorAdapterOptions<
  TSdk extends RevenueCatCapacitorLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
> = {
  sdk: TSdk &
    RevenueCatCapacitorLike<
      TCustomerInfo & RevenueCatCustomerInfoLike<TEntitlementInfo>
    >;
};
