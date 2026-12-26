import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { SuperwallAdapterOptions } from "src/types/SuperwallAdapterOptions";
import type { SuperwallEntitlementLike } from "src/types/SuperwallEntitlementLike";
import type { SuperwallLike } from "src/types/SuperwallLike";
import type { SuperwallSubscriptionStatusLike } from "src/types/SuperwallSubscriptionStatusLike";
import type { SuperwallUserAttributesLike } from "src/types/SuperwallUserAttributesLike";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";
import { SUBSCRIPTION_STATUS_EVENT } from "src/utils/constants/events";

const getIdentity = ({
  appUserId,
  aliasId,
}: SuperwallUserAttributesLike): AdapterIdentity | null => {
  if (typeof appUserId === "string" && appUserId !== "") {
    return { id: appUserId, key: appUserId };
  }

  if (typeof aliasId === "string" && aliasId !== "") {
    return { id: null, key: aliasId };
  }

  return null;
};

const readIdentity = async (sdk: SuperwallLike) => {
  const identity = getIdentity(await sdk.getUserAttributes());

  if (identity === null) {
    throw new PerkError({
      code: "READ_FAILED",
      message:
        "Superwall reported no user. Configure Superwall before perk.start().",
    });
  }

  return identity;
};

const getAdapterSnapshot = (
  status: SuperwallSubscriptionStatusLike,
  identity: AdapterIdentity,
): AdapterSnapshot<
  SuperwallSubscriptionStatusLike,
  SuperwallEntitlementLike
> => {
  const active = new Map(
    status.status === "ACTIVE"
      ? status.entitlements.map((entitlement) => [entitlement.id, entitlement])
      : [],
  );

  return {
    identity,
    native: status,
    entitlement: (key) => {
      if (status.status === "UNKNOWN") {
        return { access: "unknown", native: null, recheckAt: null };
      }

      const entitlement = active.get(key);

      if (entitlement === undefined) {
        return { access: "denied", native: null, recheckAt: null };
      }

      return { access: "granted", native: entitlement, recheckAt: null };
    },
    evidence: UNKNOWN_EVIDENCE,
  };
};

/**
 * Superwall's Expo SDK as Perk's entitlement authority, over the
 * `SuperwallExpoModule` the application configured. Access follows
 * Superwall's subscription status: `UNKNOWN` leaves every entitlement
 * `unknown`, `INACTIVE` denies them, and `ACTIVE` grants the entitlements it
 * lists. Users switch through `identify`, and the anonymous subject through
 * `reset`, only when the user is identified. No paywall, purchase, restore or
 * status-setting API is ever called.
 *
 * @example
 * ```ts
 * import { SuperwallExpoModule } from "expo-superwall";
 *
 * const perk = new Perk({
 *   adapter: superwall({ sdk: SuperwallExpoModule }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const superwall = <TSdk extends SuperwallLike>({
  sdk,
}: SuperwallAdapterOptions<TSdk>): EntitlementAdapter<
  TSdk,
  SuperwallSubscriptionStatusLike,
  SuperwallEntitlementLike
> =>
  createEntitlementAdapter({
    name: "superwall",
    open: ({ invalidate }) => {
      const handleSubscriptionStatusChange = () => invalidate();

      const subscription = sdk.addListener(
        SUBSCRIPTION_STATUS_EVENT,
        handleSubscriptionStatusChange,
      );

      return {
        native: sdk,
        read: async () => {
          const identity = await readIdentity(sdk);
          const status = await sdk.getSubscriptionStatus();
          const after = await readIdentity(sdk);

          if (after.key !== identity.key || after.id !== identity.id) {
            throw new PerkError({
              code: "IDENTITY_MISMATCH",
              message:
                "Superwall's user changed during the read. Change users with perk.identity(), not through Superwall.",
            });
          }

          return getAdapterSnapshot(status, identity);
        },
        identity: async (id, { signal }) => {
          const current = getIdentity(await sdk.getUserAttributes());

          if ((current?.id ?? null) === id || signal.aborted) {
            return;
          }

          if (id === null) {
            await sdk.reset();

            return;
          }

          await sdk.identify(id);
        },
        dispose: () => {
          subscription.remove();
        },
      };
    },
  });
