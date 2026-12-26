import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { OpenMeterAdapterOptions } from "src/types/OpenMeterAdapterOptions";
import type { OpenMeterEntitlementLike } from "src/types/OpenMeterEntitlementLike";
import type { OpenMeterLike } from "src/types/OpenMeterLike";

type Entitlements<TEntitlement> = {
  readonly [feature: string]: TEntitlement;
};

const readEntitlements = async <TEntitlement extends OpenMeterEntitlementLike>(
  sdk: OpenMeterLike<TEntitlement>,
  customer: string,
  signal: AbortSignal,
) => {
  const access = await sdk.customers.getAccess(customer, { signal });

  if (access === undefined) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "OpenMeter answered without the access of the customer.",
    });
  }

  return access.entitlements;
};

const getAdapterSnapshot = <TEntitlement extends OpenMeterEntitlementLike>(
  entitlements: Entitlements<TEntitlement>,
  customer: string,
  revalidatedAt: number,
): AdapterSnapshot<Entitlements<TEntitlement>, TEntitlement> => {
  const byFeature = new Map(Object.entries(entitlements));

  return {
    identity: { id: customer, key: customer },
    native: entitlements,
    entitlement: (key) => {
      const entitlement = byFeature.get(key);

      if (entitlement === undefined) {
        return { access: "denied", native: null, recheckAt: null };
      }

      return {
        access: entitlement.hasAccess ? "granted" : "denied",
        native: entitlement,
        recheckAt: null,
        limit: entitlement.totalAvailableGrantAmount ?? null,
      };
    },
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt,
      integrity: "unknown",
    },
  };
};

/**
 * OpenMeter as Perk's entitlement authority on the server, for one customer,
 * over the OpenMeter client the server created. OpenMeter decides access: a
 * feature is granted while its entitlement says `hasAccess`, which a metered
 * one stops to say once it is used up. A limit is the amount that was
 * granted. Every read is one call, so the subject is fixed and a Perk serves
 * one request. Nothing that ingests, grants or changes is ever called.
 *
 * @example
 * ```ts
 * import { OpenMeter } from "@openmeter/sdk";
 *
 * const client = new OpenMeter({ apiKey: OPENMETER_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: openmeter({ sdk: client, customer: user.id }),
 *   schema: { premium: entitlement(), exports: limit() },
 * });
 * ```
 */
export const openmeter = <
  TSdk extends OpenMeterLike<TEntitlement>,
  TEntitlement extends OpenMeterEntitlementLike,
>({
  sdk,
  customer,
}: OpenMeterAdapterOptions<TSdk, TEntitlement>): EntitlementAdapter<
  TSdk,
  Entitlements<TEntitlement>,
  TEntitlement
> & { readonly limits: true } =>
  createEntitlementAdapter({
    name: "openmeter",
    limits: true,
    open: ({ now }) => ({
      native: sdk,
      read: async ({ signal }) =>
        getAdapterSnapshot(
          await readEntitlements(sdk, customer, signal),
          customer,
          now(),
        ),
      dispose: () => {},
    }),
  });
