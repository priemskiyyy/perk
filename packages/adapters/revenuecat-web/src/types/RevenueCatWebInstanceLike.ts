import type { RevenueCatWebCustomerInfoLike } from "src/types/RevenueCatWebCustomerInfoLike";

/**
 * The part of a configured purchases-js `Purchases` instance the adapter
 * calls. Purchase, paywall and offering methods are deliberately absent: the
 * adapter cannot call them.
 *
 * @example
 * ```ts
 * const purchases: RevenueCatWebInstanceLike = Purchases.getSharedInstance();
 * ```
 */
export type RevenueCatWebInstanceLike<
  TCustomerInfo extends RevenueCatWebCustomerInfoLike =
    RevenueCatWebCustomerInfoLike,
> = {
  getCustomerInfo: () => Promise<TCustomerInfo>;
  getAppUserId: () => string;
  isAnonymous: () => boolean;
  changeUser: (newAppUserId: string) => Promise<unknown>;
};
