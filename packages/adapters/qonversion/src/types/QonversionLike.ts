import type { QonversionEntitlementLike } from "src/types/QonversionEntitlementLike";
import type { QonversionUserLike } from "src/types/QonversionUserLike";

/**
 * The part of the Qonversion SDK the adapter calls: the instance that
 * `Qonversion.getSharedInstance()` returns satisfies it, so the package
 * imports no SDK. Purchase, restore, sync and listener methods are
 * deliberately absent: the adapter cannot call them.
 *
 * @example
 * ```ts
 * import Qonversion from "@qonversion/react-native-sdk";
 *
 * const sdk: QonversionLike = Qonversion.getSharedInstance();
 * ```
 */
export type QonversionLike<
  TEntitlement extends QonversionEntitlementLike = QonversionEntitlementLike,
> = {
  checkEntitlements: () => Promise<ReadonlyMap<string, TEntitlement>>;
  userInfo: () => Promise<QonversionUserLike>;
  identify: (userId: string) => Promise<unknown>;
  logout: () => void;
};
