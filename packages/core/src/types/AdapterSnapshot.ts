import type { AdapterEntitlement } from "src/types/AdapterEntitlement";
import type { AdapterEvidence } from "src/types/AdapterEvidence";
import type { AdapterIdentity } from "src/types/AdapterIdentity";

/**
 * One whole-subject read. Perk asks `entitlement` once for every provider key
 * it requested, so no key can be left undecided: a key a complete provider
 * answer does not list is `denied`, and one the provider cannot decide is
 * `unknown`.
 *
 * @example
 * ```ts
 * const snapshot: AdapterSnapshot<Profile, AccessLevel> = {
 *   identity: { id: profile.customerUserId ?? null, key: profile.profileId },
 *   native: profile,
 *   entitlement: (key) => ({ access: "denied", native: null, recheckAt: null }),
 *   evidence: { source: "unknown", issuedAt: null, revalidatedAt: null, integrity: "unknown" },
 * };
 * ```
 */
export type AdapterSnapshot<
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly identity: AdapterIdentity;
  readonly native: TNativeSnapshot;
  readonly entitlement: (key: string) => AdapterEntitlement<TNativeEntitlement>;
  readonly evidence: AdapterEvidence;
};
