import type { RevenueCatWebCustomerInfoLike } from "src/types/RevenueCatWebCustomerInfoLike";
import type { RevenueCatWebInstanceLike } from "src/types/RevenueCatWebInstanceLike";

/**
 * The part of purchases-js the adapter calls: the `Purchases` class it
 * exports satisfies it, so the package imports no SDK. The adapter reads the
 * shared instance `Purchases.configure()` set up on every call, and
 * generates an anonymous App User ID with the class's own format when the
 * subject becomes anonymous.
 *
 * @example
 * ```ts
 * import { Purchases } from "@revenuecat/purchases-js";
 *
 * const sdk: RevenueCatWebLike = Purchases;
 * ```
 */
export type RevenueCatWebLike<
  TCustomerInfo extends RevenueCatWebCustomerInfoLike =
    RevenueCatWebCustomerInfoLike,
> = {
  getSharedInstance: () => RevenueCatWebInstanceLike<TCustomerInfo>;
  generateRevenueCatAnonymousAppUserId: () => string;
};
