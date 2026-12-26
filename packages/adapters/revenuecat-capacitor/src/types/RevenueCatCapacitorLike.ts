import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";

type CustomerInfoListener<TCustomerInfo> = (
  customerInfo: TCustomerInfo,
) => void;

/**
 * The part of the RevenueCat Capacitor plugin the adapter calls: the
 * `Purchases` plugin that `@revenuecat/purchases-capacitor` exports satisfies
 * it, so the package imports no SDK. Every call answers with an object, and a
 * change listener is registered and removed by a callback id. Purchase,
 * restore, sync and offering methods are deliberately absent: the adapter
 * cannot call them.
 *
 * @example
 * ```ts
 * import { Purchases } from "@revenuecat/purchases-capacitor";
 *
 * const sdk: RevenueCatCapacitorLike = Purchases;
 * ```
 */
export type RevenueCatCapacitorLike<
  TCustomerInfo extends RevenueCatCustomerInfoLike = RevenueCatCustomerInfoLike,
> = {
  getCustomerInfo: () => Promise<{ customerInfo: TCustomerInfo }>;
  getAppUserID: () => Promise<{ appUserID: string }>;
  isAnonymous: () => Promise<{ isAnonymous: boolean }>;
  logIn: (options: { appUserID: string }) => Promise<unknown>;
  logOut: () => Promise<unknown>;
  invalidateCustomerInfoCache: () => Promise<void>;
  addCustomerInfoUpdateListener: (
    listener: CustomerInfoListener<TCustomerInfo>,
  ) => Promise<string>;
  removeCustomerInfoUpdateListener: (options: {
    listenerToRemove: string;
  }) => Promise<unknown>;
};
