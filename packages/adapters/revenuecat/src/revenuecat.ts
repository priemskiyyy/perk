import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { RevenueCatAdapterOptions } from "src/types/RevenueCatAdapterOptions";
import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";
import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";
import type { RevenueCatLike } from "src/types/RevenueCatLike";
import { VERIFICATION_INTEGRITY } from "src/utils/constants/verificationIntegrity";

const getAdapterSnapshot = <
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
>(
  customerInfo: TCustomerInfo,
  identity: AdapterIdentity,
): AdapterSnapshot<TCustomerInfo, TEntitlementInfo> => {
  const active = new Map(Object.entries(customerInfo.entitlements.active));
  const all = new Map(Object.entries(customerInfo.entitlements.all));
  const issuedAt = Date.parse(customerInfo.requestDate);

  return {
    identity,
    native: customerInfo,
    entitlement: (key) => {
      const activeInfo = active.get(key);

      return {
        access: activeInfo === undefined ? "denied" : "granted",
        native: all.get(key) ?? null,
        recheckAt: activeInfo?.expirationDateMillis ?? null,
      };
    },
    evidence: {
      source: "unknown",
      issuedAt: Number.isNaN(issuedAt) ? null : issuedAt,
      revalidatedAt: null,
      integrity:
        VERIFICATION_INTEGRITY.get(customerInfo.entitlements.verification) ??
        "unknown",
    },
  };
};

/**
 * RevenueCat's React Native SDK as Perk's entitlement authority, over the
 * `Purchases` class the application configured. An entitlement is granted
 * while `customerInfo.entitlements.active` lists it. `refresh()` invalidates
 * RevenueCat's cache before reading, users switch through `logIn`, and the
 * anonymous subject through `logOut`, only when the user is not anonymous
 * already. No purchase, restore, sync or offering API is ever called.
 *
 * @example
 * ```ts
 * import Purchases from "react-native-purchases";
 *
 * Purchases.configure({ apiKey: REVENUECAT_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: revenuecat({ sdk: Purchases }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const revenuecat = <
  TSdk extends RevenueCatLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
>({
  sdk,
}: RevenueCatAdapterOptions<
  TSdk,
  TCustomerInfo,
  TEntitlementInfo
>): EntitlementAdapter<TSdk, TCustomerInfo, TEntitlementInfo> =>
  createEntitlementAdapter({
    name: "revenuecat",
    open: ({ invalidate }) => {
      const handleCustomerInfoUpdate = () => invalidate();

      sdk.addCustomerInfoUpdateListener(handleCustomerInfoUpdate);

      return {
        native: sdk,
        read: async ({ mode }) => {
          if (mode === "refresh") {
            await sdk.invalidateCustomerInfoCache();
          }

          const appUserID = await sdk.getAppUserID();
          const anonymous = await sdk.isAnonymous();
          const customerInfo = await sdk.getCustomerInfo();

          if ((await sdk.getAppUserID()) !== appUserID) {
            throw new PerkError({
              code: "IDENTITY_MISMATCH",
              message:
                "RevenueCat's App User ID changed during the read. Change users with perk.identity(), not through Purchases.",
            });
          }

          return getAdapterSnapshot(customerInfo, {
            id: anonymous ? null : appUserID,
            key: appUserID,
          });
        },
        identity: async (id, { signal }) => {
          if (id !== null) {
            if ((await sdk.getAppUserID()) !== id && !signal.aborted) {
              await sdk.logIn(id);
            }

            return;
          }

          if ((await sdk.isAnonymous()) || signal.aborted) {
            return;
          }

          await sdk.logOut();
        },
        dispose: () => {
          sdk.removeCustomerInfoUpdateListener(handleCustomerInfoUpdate);
        },
      };
    },
  });
