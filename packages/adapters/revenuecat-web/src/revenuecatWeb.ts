import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { RevenueCatWebAdapterOptions } from "src/types/RevenueCatWebAdapterOptions";
import type { RevenueCatWebCustomerInfoLike } from "src/types/RevenueCatWebCustomerInfoLike";
import type { RevenueCatWebEntitlementInfoLike } from "src/types/RevenueCatWebEntitlementInfoLike";
import type { RevenueCatWebLike } from "src/types/RevenueCatWebLike";

const toTime = (date: Date | null) => {
  const time = date?.getTime() ?? null;

  if (time === null || Number.isNaN(time)) {
    return null;
  }

  return time;
};

const getAdapterSnapshot = <
  TCustomerInfo extends RevenueCatWebCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatWebEntitlementInfoLike,
>(
  customerInfo: TCustomerInfo,
  identity: AdapterIdentity,
): AdapterSnapshot<TCustomerInfo, TEntitlementInfo> => {
  const active = new Map(Object.entries(customerInfo.entitlements.active));
  const all = new Map(Object.entries(customerInfo.entitlements.all));

  return {
    identity,
    native: customerInfo,
    entitlement: (key) => {
      const activeInfo = active.get(key);

      return {
        access: activeInfo === undefined ? "denied" : "granted",
        native: all.get(key) ?? null,
        recheckAt: toTime(activeInfo?.expirationDate ?? null),
      };
    },
    evidence: {
      source: "unknown",
      issuedAt: toTime(customerInfo.requestDate),
      revalidatedAt: null,
      integrity: "unknown",
    },
  };
};

/**
 * RevenueCat's web SDK, purchases-js, as Perk's entitlement authority, over
 * the `Purchases` class whose shared instance the application configured. An
 * entitlement is granted while `customerInfo.entitlements.active` lists it.
 * Every read asks the shared instance again, users switch through
 * `changeUser`, and the anonymous subject through a new anonymous App User
 * ID, only when the user is not anonymous already. No purchase, paywall or
 * offering API is ever called.
 *
 * @example
 * ```ts
 * import { Purchases } from "@revenuecat/purchases-js";
 *
 * Purchases.configure({ apiKey: REVENUECAT_WEB_API_KEY, appUserId: user.id });
 *
 * const perk = new Perk({
 *   adapter: revenuecatWeb({ sdk: Purchases }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const revenuecatWeb = <
  TSdk extends RevenueCatWebLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatWebCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatWebEntitlementInfoLike,
>({
  sdk,
}: RevenueCatWebAdapterOptions<
  TSdk,
  TCustomerInfo,
  TEntitlementInfo
>): EntitlementAdapter<TSdk, TCustomerInfo, TEntitlementInfo> =>
  createEntitlementAdapter({
    name: "revenuecat-web",
    open: () => ({
      native: sdk,
      read: async () => {
        const purchases = sdk.getSharedInstance();
        const appUserId = purchases.getAppUserId();
        const anonymous = purchases.isAnonymous();
        const customerInfo = await purchases.getCustomerInfo();

        if (sdk.getSharedInstance().getAppUserId() !== appUserId) {
          throw new PerkError({
            code: "IDENTITY_MISMATCH",
            message:
              "RevenueCat's App User ID changed during the read. Change users with perk.identity(), not through Purchases.",
          });
        }

        return getAdapterSnapshot(customerInfo, {
          id: anonymous ? null : appUserId,
          key: appUserId,
        });
      },
      identity: async (id, { signal }) => {
        if (signal.aborted) {
          return;
        }

        const purchases = sdk.getSharedInstance();

        if (id !== null) {
          if (purchases.getAppUserId() !== id) {
            await purchases.changeUser(id);
          }

          return;
        }

        if (purchases.isAnonymous()) {
          return;
        }

        await purchases.changeUser(sdk.generateRevenueCatAnonymousAppUserId());
      },
      dispose: () => {},
    }),
  });
