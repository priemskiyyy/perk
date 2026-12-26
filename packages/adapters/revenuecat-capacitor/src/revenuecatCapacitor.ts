import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { RevenueCatCapacitorAdapterOptions } from "src/types/RevenueCatCapacitorAdapterOptions";
import type { RevenueCatCapacitorLike } from "src/types/RevenueCatCapacitorLike";
import type { RevenueCatCustomerInfoLike } from "src/types/RevenueCatCustomerInfoLike";
import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";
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
 * RevenueCat's Capacitor plugin as Perk's entitlement authority, over the
 * `Purchases` plugin the application configured. An entitlement is granted
 * while `customerInfo.entitlements.active` lists it. `refresh()` invalidates
 * RevenueCat's cache before reading, users switch through `logIn`, and the
 * anonymous subject through `logOut`, only when the user is not anonymous
 * already. The change listener's id arrives asynchronously, so a dispose
 * removes the listener once it does. No purchase, restore, sync or offering
 * API is ever called.
 *
 * @example
 * ```ts
 * import { Purchases } from "@revenuecat/purchases-capacitor";
 *
 * await Purchases.configure({ apiKey: REVENUECAT_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: revenuecatCapacitor({ sdk: Purchases }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const revenuecatCapacitor = <
  TSdk extends RevenueCatCapacitorLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
>({
  sdk,
}: RevenueCatCapacitorAdapterOptions<
  TSdk,
  TCustomerInfo,
  TEntitlementInfo
>): EntitlementAdapter<TSdk, TCustomerInfo, TEntitlementInfo> =>
  createEntitlementAdapter({
    name: "revenuecat-capacitor",
    open: ({ invalidate }) => {
      const handleCustomerInfoUpdate = () => invalidate();

      const registration = sdk
        .addCustomerInfoUpdateListener(handleCustomerInfoUpdate)
        .catch(() => null);

      const removeListener = async () => {
        const listenerToRemove = await registration;

        if (listenerToRemove === null) {
          return;
        }

        await sdk.removeCustomerInfoUpdateListener({ listenerToRemove });
      };

      return {
        native: sdk,
        read: async ({ mode }) => {
          if (mode === "refresh") {
            await sdk.invalidateCustomerInfoCache();
          }

          const { appUserID } = await sdk.getAppUserID();
          const { isAnonymous: anonymous } = await sdk.isAnonymous();
          const { customerInfo } = await sdk.getCustomerInfo();

          if ((await sdk.getAppUserID()).appUserID !== appUserID) {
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
            const { appUserID } = await sdk.getAppUserID();

            if (appUserID !== id && !signal.aborted) {
              await sdk.logIn({ appUserID: id });
            }

            return;
          }

          const { isAnonymous: anonymous } = await sdk.isAnonymous();

          if (anonymous || signal.aborted) {
            return;
          }

          await sdk.logOut();
        },
        dispose: () => {
          removeListener().catch(() => {});
        },
      };
    },
  });
