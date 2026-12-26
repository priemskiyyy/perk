import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { StiggAdapterOptions } from "src/types/StiggAdapterOptions";
import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";
import type { StiggLike } from "src/types/StiggLike";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";
import { ENTITLEMENTS_UPDATED_EVENT } from "src/utils/constants/events";
import { ANONYMOUS_IDENTITY } from "src/utils/constants/identity";

type BooleanEntitlements<TBooleanEntitlement> = {
  readonly [featureId: string]: TBooleanEntitlement;
};

const getAdapterSnapshot = <
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
>(
  answers: readonly (readonly [string, TBooleanEntitlement])[],
  identity: AdapterIdentity,
): AdapterSnapshot<
  BooleanEntitlements<TBooleanEntitlement>,
  TBooleanEntitlement
> => {
  const byFeature = new Map(answers);

  return {
    identity,
    native: Object.fromEntries(answers),
    entitlement: (key) => {
      const answer = byFeature.get(key);

      if (answer === undefined) {
        return { access: "unknown", native: null, recheckAt: null };
      }

      if (answer.isFallback) {
        return { access: "unknown", native: answer, recheckAt: null };
      }

      return {
        access: answer.hasAccess ? "granted" : "denied",
        native: answer,
        recheckAt: null,
      };
    },
    evidence: UNKNOWN_EVIDENCE,
  };
};

/**
 * Stigg's browser client as Perk's entitlement authority, over the client
 * the application initialized. Every requested feature is one
 * `getBooleanEntitlement` read from Stigg's loaded entitlements. Stigg
 * decides access; an answer served from a fallback, such as before a
 * customer is set or when Stigg cannot load one, is `unknown`, never
 * `denied`. Customers switch through `setCustomerId`, and the anonymous
 * subject, which Stigg does not have, through `clearCustomer`. No checkout,
 * paywall, subscription or credit API is ever called.
 *
 * @example
 * ```ts
 * import { Stigg } from "@stigg/js-client-sdk";
 *
 * const client = Stigg.initialize({ apiKey: STIGG_CLIENT_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: stigg({ sdk: client }),
 *   schema: { premium: entitlement({ key: "feature-premium" }) },
 * });
 *
 * await perk.start({ identity: customer?.id ?? null });
 * ```
 */
export const stigg = <
  TSdk extends StiggLike<TBooleanEntitlement>,
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
>({
  sdk,
}: StiggAdapterOptions<TSdk, TBooleanEntitlement>): EntitlementAdapter<
  TSdk,
  BooleanEntitlements<TBooleanEntitlement>,
  TBooleanEntitlement
> =>
  createEntitlementAdapter({
    name: "stigg",
    open: ({ keys, invalidate }) => {
      let customer: string | null = null;

      const handleEntitlementsUpdate = () => invalidate();

      sdk.addListener(ENTITLEMENTS_UPDATED_EVENT, handleEntitlementsUpdate);

      return {
        native: sdk,
        read: async ({ mode }) => {
          if (customer === null && sdk.isCustomerLoaded) {
            throw new PerkError({
              code: "IDENTITY_MISMATCH",
              message:
                "Stigg has a customer that Perk did not set. Set customers with perk.identity(), not through Stigg.",
            });
          }

          if (mode === "refresh") {
            await sdk.refresh();
          }

          return getAdapterSnapshot(
            keys.map((featureId): [string, TBooleanEntitlement] => [
              featureId,
              sdk.getBooleanEntitlement({ featureId }),
            ]),
            customer === null
              ? ANONYMOUS_IDENTITY
              : { id: customer, key: customer },
          );
        },
        identity: async (id, { signal }) => {
          if (signal.aborted) {
            return;
          }

          if (id === null) {
            sdk.clearCustomer();
            customer = null;

            return;
          }

          await sdk.setCustomerId(id);
          customer = id;
        },
        dispose: () => {
          sdk.removeListener(
            ENTITLEMENTS_UPDATED_EVENT,
            handleEntitlementsUpdate,
          );
        },
      };
    },
  });
