import { createEntitlementAdapter } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { AdaptyAccessLevelLike } from "src/types/AdaptyAccessLevelLike";
import type { AdaptyAdapterOptions } from "src/types/AdaptyAdapterOptions";
import type { AdaptyLike } from "src/types/AdaptyLike";
import type { AdaptyProfileLike } from "src/types/AdaptyProfileLike";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";
import { LATEST_PROFILE_EVENT } from "src/utils/constants/events";

const getAdapterSnapshot = <
  TProfile extends AdaptyProfileLike<TAccessLevel>,
  TAccessLevel extends AdaptyAccessLevelLike,
>(
  profile: TProfile,
): AdapterSnapshot<TProfile, TAccessLevel> => {
  const accessLevels = new Map(Object.entries(profile.accessLevels ?? {}));

  return {
    identity: { id: profile.customerUserId ?? null, key: profile.profileId },
    native: profile,
    entitlement: (key) => {
      const accessLevel = accessLevels.get(key);

      if (accessLevel === undefined) {
        return { access: "denied", native: null, recheckAt: null };
      }

      if (!accessLevel.isActive) {
        return { access: "denied", native: accessLevel, recheckAt: null };
      }

      return {
        access: "granted",
        native: accessLevel,
        recheckAt: accessLevel.expiresAt?.getTime() ?? null,
      };
    },
    evidence: UNKNOWN_EVIDENCE,
  };
};

/**
 * Adapty's React Native SDK as Perk's entitlement authority, over the
 * `adapty` instance the application activated. An access level grants its
 * entitlement while Adapty marks it active. Reads call `getProfile`, which
 * falls back to Adapty's cache without saying so, so nothing is claimed
 * about freshness. Users switch through `identify`, and the anonymous subject
 * through `logout`, only when the profile is not anonymous already. No
 * purchase, restore or paywall API is ever called.
 *
 * @example
 * ```ts
 * import { adapty as adaptySdk } from "react-native-adapty";
 *
 * await adaptySdk.activate(ADAPTY_PUBLIC_SDK_KEY);
 *
 * const perk = new Perk({
 *   adapter: adapty({ sdk: adaptySdk }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const adapty = <
  TSdk extends AdaptyLike<TProfile>,
  TProfile extends AdaptyProfileLike<TAccessLevel>,
  TAccessLevel extends AdaptyAccessLevelLike,
>({
  sdk,
}: AdaptyAdapterOptions<TSdk, TProfile, TAccessLevel>): EntitlementAdapter<
  TSdk,
  TProfile,
  TAccessLevel
> =>
  createEntitlementAdapter({
    name: "adapty",
    open: ({ invalidate }) => {
      const handleLatestProfileLoad = () => invalidate();

      const subscription = sdk.addEventListener(
        LATEST_PROFILE_EVENT,
        handleLatestProfileLoad,
      );

      return {
        native: sdk,
        read: async () => getAdapterSnapshot(await sdk.getProfile()),
        identity: async (id, { signal }) => {
          const profile = await sdk.getProfile();

          if ((profile.customerUserId ?? null) === id || signal.aborted) {
            return;
          }

          if (id === null) {
            await sdk.logout();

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
