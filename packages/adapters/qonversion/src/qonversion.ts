import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { QonversionAdapterOptions } from "src/types/QonversionAdapterOptions";
import type { QonversionEntitlementLike } from "src/types/QonversionEntitlementLike";
import type { QonversionLike } from "src/types/QonversionLike";
import type { QonversionUserLike } from "src/types/QonversionUserLike";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";

const getIdentity = ({
  qonversionId,
  identityId,
}: QonversionUserLike): AdapterIdentity => ({
  id: identityId ?? null,
  key: identityId ?? qonversionId,
});

const getAdapterSnapshot = <TEntitlement extends QonversionEntitlementLike>(
  entitlements: ReadonlyMap<string, TEntitlement>,
  identity: AdapterIdentity,
): AdapterSnapshot<ReadonlyMap<string, TEntitlement>, TEntitlement> => ({
  identity,
  native: entitlements,
  entitlement: (key) => {
    const entitlement = entitlements.get(key);

    if (entitlement === undefined) {
      return { access: "denied", native: null, recheckAt: null };
    }

    if (!entitlement.isActive) {
      return { access: "denied", native: entitlement, recheckAt: null };
    }

    return {
      access: "granted",
      native: entitlement,
      recheckAt: entitlement.expirationDate?.getTime() ?? null,
    };
  },
  evidence: UNKNOWN_EVIDENCE,
});

/**
 * Qonversion's React Native SDK as Perk's entitlement authority, over the
 * shared instance the application initialized. An entitlement is granted
 * while Qonversion marks it active. Reads call `checkEntitlements`, which
 * falls back to Qonversion's cache without saying so, so nothing is claimed
 * about freshness. Users switch through `identify`, and the anonymous subject
 * through `logout`, only when the user is identified. The adapter sets no
 * Qonversion listener: that slot belongs to the application. No purchase,
 * restore or sync API is ever called.
 *
 * @example
 * ```ts
 * import Qonversion, { LaunchMode, QonversionConfigBuilder } from "@qonversion/react-native-sdk";
 *
 * Qonversion.initialize(
 *   new QonversionConfigBuilder(QONVERSION_PROJECT_KEY, LaunchMode.SUBSCRIPTION_MANAGEMENT).build(),
 * );
 *
 * const perk = new Perk({
 *   adapter: qonversion({ sdk: Qonversion.getSharedInstance() }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const qonversion = <
  TSdk extends QonversionLike<TEntitlement>,
  TEntitlement extends QonversionEntitlementLike,
>({
  sdk,
}: QonversionAdapterOptions<TSdk, TEntitlement>): EntitlementAdapter<
  TSdk,
  ReadonlyMap<string, TEntitlement>,
  TEntitlement
> =>
  createEntitlementAdapter({
    name: "qonversion",
    open: () => ({
      native: sdk,
      read: async () => {
        const identity = getIdentity(await sdk.userInfo());
        const entitlements = await sdk.checkEntitlements();
        const after = getIdentity(await sdk.userInfo());

        if (after.key !== identity.key || after.id !== identity.id) {
          throw new PerkError({
            code: "IDENTITY_MISMATCH",
            message:
              "Qonversion's user changed during the read. Change users with perk.identity(), not through Qonversion.",
          });
        }

        return getAdapterSnapshot(entitlements, identity);
      },
      identity: async (id, { signal }) => {
        const current = getIdentity(await sdk.userInfo());

        if (current.id === id || signal.aborted) {
          return;
        }

        if (id === null) {
          sdk.logout();

          return;
        }

        await sdk.identify(id);
      },
      dispose: () => {},
    }),
  });
