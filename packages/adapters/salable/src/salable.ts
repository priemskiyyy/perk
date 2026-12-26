import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterEntitlement,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { SalableAdapterOptions } from "src/types/SalableAdapterOptions";
import type { SalableEntitlementLike } from "src/types/SalableEntitlementLike";
import type { SalableLike } from "src/types/SalableLike";

const listEntitlements = async <TEntitlement extends SalableEntitlementLike>(
  sdk: SalableLike<TEntitlement>,
  queryParameters: { granteeId: string; owner?: string },
) => {
  const answer = await sdk.api.entitlements.check.get({ queryParameters });
  const entitlements = answer?.data?.entitlements ?? null;

  if (entitlements === null) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "Salable's answer holds no list of entitlements.",
    });
  }

  return entitlements;
};

const getRecheckAt = ({ expiryDate }: SalableEntitlementLike) => {
  const expiresAt = Date.parse(expiryDate ?? "");

  return Number.isNaN(expiresAt) ? null : expiresAt;
};

const findEntitlement = <TEntitlement extends SalableEntitlementLike>(
  entitlements: readonly TEntitlement[],
  key: string,
): AdapterEntitlement<TEntitlement> => {
  const entries = entitlements.filter(({ value }) => value === key);
  const [entry] = entries;

  if (entry === undefined) {
    return { access: "denied", native: null, recheckAt: null };
  }

  const entitlement = entries.find(({ type }) => type === "entitlement");

  if (entitlement === undefined) {
    return { access: "unknown", native: entry, recheckAt: null };
  }

  return {
    access: "granted",
    native: entitlement,
    recheckAt: getRecheckAt(entitlement),
  };
};

const getAdapterSnapshot = <TEntitlement extends SalableEntitlementLike>(
  entitlements: readonly TEntitlement[],
  grantee: string,
  revalidatedAt: number,
): AdapterSnapshot<readonly TEntitlement[], TEntitlement> => ({
  identity: { id: grantee, key: grantee },
  native: entitlements,
  entitlement: (key) => findEntitlement(entitlements, key),
  evidence: {
    source: "network",
    issuedAt: null,
    revalidatedAt,
    integrity: "unverified",
  },
});

/**
 * Salable as Perk's entitlement authority on the server, for one grantee, over
 * the Salable client the server created. One request asks for everything the
 * grantee has access to, and an entitlement is granted while Salable lists it.
 * Its expiry is when Perk looks again. A grantee that Salable does not know
 * fails the read, so everything is `unknown` and not `denied`.
 *
 * The subject is fixed, so a Perk serves one request. Nothing that creates,
 * changes or charges is ever called.
 *
 * @example
 * ```ts
 * import { Salable } from "@salable/sdk";
 *
 * const client = new Salable(SALABLE_API_KEY);
 *
 * const perk = new Perk({
 *   adapter: salable({ sdk: client, grantee: user.id }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const salable = <
  TSdk extends SalableLike<TEntitlement>,
  TEntitlement extends SalableEntitlementLike,
>({
  sdk,
  grantee,
  owner,
}: SalableAdapterOptions<TSdk, TEntitlement>): EntitlementAdapter<
  TSdk,
  readonly TEntitlement[],
  TEntitlement
> =>
  createEntitlementAdapter({
    name: "salable",
    open: ({ now }) => ({
      native: sdk,
      read: async () => {
        const entitlements = await listEntitlements(sdk, {
          granteeId: grantee,
          ...(owner === undefined ? {} : { owner }),
        });

        return getAdapterSnapshot(entitlements, grantee, now());
      },
      dispose: () => {},
    }),
  });
