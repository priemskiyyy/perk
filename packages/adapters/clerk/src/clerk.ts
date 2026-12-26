import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type {
  AdapterEvidence,
  AdapterIdentity,
  AdapterSnapshot,
  EntitlementAdapter,
} from "@priemskiyyy/perk";

import type { ClerkAdapterOptions } from "src/types/ClerkAdapterOptions";
import type { ClerkClaims } from "src/types/ClerkClaims";
import type { ClerkFeature } from "src/types/ClerkFeature";
import type { ClerkLike } from "src/types/ClerkLike";
import { SIGNED_OUT_IDENTITY } from "src/utils/constants/identity";
import { ORGANIZATION_SCOPES, USER_SCOPES } from "src/utils/constants/scopes";
import { findFeature } from "src/utils/internal/findFeature";
import { listFeatures } from "src/utils/internal/listFeatures";
import { readClaims } from "src/utils/internal/readClaims";

type Snapshot = AdapterSnapshot<ClerkClaims | null, ClerkFeature>;

type Proof = Pick<AdapterEvidence, "source" | "revalidatedAt">;

const SECOND = 1_000;

const checkKey = (key: string) => {
  const [, scope, ...rest] = key.split(":").reverse();
  const isScope = [undefined, ...USER_SCOPES, ...ORGANIZATION_SCOPES];

  if (rest.length === 0 && isScope.includes(scope)) {
    return;
  }

  throw new PerkError({
    code: "INVALID_CONFIGURATION",
    message: `"${key}" is no feature of Clerk. Write its slug, or "user:" or "org:" and the slug.`,
  });
};

const createFeatureSearch = ({
  v,
  sts,
  pla,
  fea,
}: ClerkClaims): Snapshot["entitlement"] => {
  const isWithoutBilling = pla === undefined && fea === undefined;

  if (v !== 2 || sts === "pending" || isWithoutBilling) {
    return () => ({ access: "unknown", native: null, recheckAt: null });
  }

  const features = listFeatures(fea ?? "");

  return (key) => {
    const feature = findFeature(features, key);

    return {
      access: feature === null ? "denied" : "granted",
      native: feature,
      recheckAt: null,
    };
  };
};

const getSignedOutSnapshot = (): Snapshot => ({
  identity: SIGNED_OUT_IDENTITY,
  native: null,
  entitlement: () => ({ access: "denied", native: null, recheckAt: null }),
  evidence: {
    source: "device",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  },
});

const getSnapshotBetween = (identity: AdapterIdentity | null): Snapshot => {
  if (identity === null) {
    throw new PerkError({
      code: "READ_FAILED",
      message: "Clerk has not loaded yet. Perk reads again as soon as it has.",
    });
  }

  return {
    identity,
    native: null,
    entitlement: () => ({ access: "unknown", native: null, recheckAt: null }),
    evidence: {
      source: "unknown",
      issuedAt: null,
      revalidatedAt: null,
      integrity: "unknown",
    },
  };
};

const getAdapterSnapshot = (claims: ClerkClaims, proof: Proof): Snapshot => {
  const { sub, o, iat, exp } = claims;
  const find = createFeatureSearch(claims);

  return {
    identity: { id: sub, key: o === undefined ? sub : `${sub}/${o.id}` },
    native: claims,
    entitlement: (key) => ({ ...find(key), recheckAt: exp * SECOND }),
    evidence: {
      ...proof,
      issuedAt: iat * SECOND,
      integrity: "unverified",
    },
  };
};

/**
 * Clerk Billing as Perk's entitlement authority in the application, over the
 * Clerk that it loaded. Clerk writes the features of the user's plan, and of
 * the active organization's plan, into the session token, and an entitlement
 * is granted while the token names its feature. A token without a plan is
 * `unknown`: Billing is not on, and that is no "no". Somebody who is signed
 * out has no features.
 *
 * The session decides the subject, so create one Perk per user and
 * organization. While Clerk goes from one session to another, everything is
 * `unknown`. `perk.refresh()` asks for a new token. Nobody is signed in or
 * out, and no checkout is ever opened.
 *
 * @example
 * ```ts
 * const clerkClient = useClerk();
 *
 * const perk = new Perk({
 *   adapter: clerk({ sdk: clerkClient }),
 *   schema: {
 *     exports: entitlement(),
 *     sso: entitlement({ key: "org:sso" }),
 *   },
 * });
 * ```
 */
export const clerk = <TSdk extends ClerkLike>({
  sdk,
}: ClerkAdapterOptions<TSdk>): EntitlementAdapter<
  TSdk,
  ClerkClaims | null,
  ClerkFeature
> =>
  createEntitlementAdapter({
    name: "clerk",
    open: ({ keys, invalidate, now }) => {
      keys.forEach(checkKey);

      const removeListener = sdk.addListener(() => invalidate());

      let identity: AdapterIdentity | null = null;
      let renewed: { token: string; at: number } | null = null;

      const getProof = (token: string): Proof =>
        token === renewed?.token
          ? { source: "cache", revalidatedAt: renewed.at }
          : { source: "unknown", revalidatedAt: null };

      const readSession = async (
        session: NonNullable<ClerkLike["session"]>,
        isRefresh: boolean,
      ) => {
        const token = await session.getToken({ skipCache: isRefresh });

        if (token === null) {
          throw new PerkError({
            code: "READ_FAILED",
            message: "Clerk has no token for this session.",
          });
        }

        if (!isRefresh) {
          return getAdapterSnapshot(readClaims(token), getProof(token));
        }

        const at = now();

        renewed = { token, at };

        return getAdapterSnapshot(readClaims(token), {
          source: "network",
          revalidatedAt: at,
        });
      };

      return {
        native: sdk,
        read: async ({ mode }) => {
          const { session } = sdk;

          if (session === undefined) {
            return getSnapshotBetween(identity);
          }

          const snapshot =
            session === null
              ? getSignedOutSnapshot()
              : await readSession(session, mode === "refresh");

          identity = snapshot.identity;

          return snapshot;
        },
        dispose: removeListener,
      };
    },
  });
