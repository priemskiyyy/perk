import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";

type CustomerInfoListener<TCustomerInfo> = (
  customerInfo: TCustomerInfo,
) => void;

/**
 * The part of the RevenueCat SDK the adapter calls: the `Purchases` class
 * that `react-native-purchases` exports satisfies it, so the package imports
 * no SDK. Purchase, restore, sync and offering methods are deliberately
 * absent: the adapter cannot call them.
 *
 * @example
 * ```ts
 * import Purchases from "react-native-purchases";
 *
 * const sdk: RevenueCatLike = Purchases;
 * ```
 */
export type RevenueCatLike<
  TCustomerInfo extends RevenueCatCustomerInfoLike = RevenueCatCustomerInfoLike,
> = {
  getCustomerInfo: () => Promise<TCustomerInfo>;
  getAppUserID: () => Promise<string>;
  isAnonymous: () => Promise<boolean>;
  logIn: (appUserID: string) => Promise<unknown>;
  logOut: () => Promise<unknown>;
  invalidateCustomerInfoCache: () => Promise<void>;
  addCustomerInfoUpdateListener: (
    listener: CustomerInfoListener<TCustomerInfo>,
  ) => void;
  removeCustomerInfoUpdateListener: (
    listener: CustomerInfoListener<TCustomerInfo>,
  ) => unknown;
};
