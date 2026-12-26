import { createEntitlementAdapter } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";
import type { StiggNodeAdapterOptions } from "src/types/StiggNodeAdapterOptions";
import type { StiggNodeLike } from "src/types/StiggNodeLike";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";

type BooleanEntitlements<TBooleanEntitlement> = {
  readonly [featureId: string]: TBooleanEntitlement;
};

const getAdapterSnapshot = <
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
>(
  answers: readonly (readonly [string, TBooleanEntitlement])[],
  customer: string,
): AdapterSnapshot<
  BooleanEntitlements<TBooleanEntitlement>,
  TBooleanEntitlement
> => {
  const byFeature = new Map(answers);

  return {
    identity: { id: customer, key: customer },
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
 * Stigg as Perk's entitlement authority on the server, for one customer, over
 * the Stigg Node client the server initialized. Every requested feature is
 * one `getBooleanEntitlement` read. Stigg decides access; an answer Stigg
 * served from a fallback, because it could not reach the customer's state,
 * is `unknown`, never `denied`. The subject is fixed, so a Perk serves one
 * request. Nothing that provisions, changes or reports usage is ever called.
 *
 * @example
 * ```ts
 * import { Stigg } from "@stigg/node-server-sdk";
 *
 * const client = Stigg.initialize({ apiKey: STIGG_SERVER_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: stiggNode({ sdk: client, customer: account.stiggCustomerId }),
 *   schema: { premium: entitlement({ key: "feature-premium" }) },
 * });
 * ```
 */
export const stiggNode = <
  TSdk extends StiggNodeLike<TBooleanEntitlement>,
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
>({
  sdk,
  customer,
}: StiggNodeAdapterOptions<TSdk, TBooleanEntitlement>): EntitlementAdapter<
  TSdk,
  BooleanEntitlements<TBooleanEntitlement>,
  TBooleanEntitlement
> =>
  createEntitlementAdapter({
    name: "stigg-node",
    open: ({ keys }) => ({
      native: sdk,
      read: async () =>
        getAdapterSnapshot(
          await Promise.all(
            keys.map(
              async (featureId): Promise<[string, TBooleanEntitlement]> => [
                featureId,
                await sdk.getBooleanEntitlement({
                  customerId: customer,
                  featureId,
                }),
              ],
            ),
          ),
          customer,
        ),
      dispose: () => {},
    }),
  });
