import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";

export const createAcceptedSnapshot = <TNativeSnapshot, TNativeEntitlement>(
  snapshot: AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>,
  keys: readonly string[],
  observedAt: number,
): AcceptedSnapshot<TNativeSnapshot, TNativeEntitlement> => {
  const { identity, evidence } = snapshot;

  return Object.freeze({
    identity: Object.freeze({ id: identity.id, key: identity.key }),
    entitlements: new Map(
      keys.map((key) => {
        const {
          access,
          native,
          recheckAt,
          limit = null,
        } = snapshot.entitlement(key);

        return [key, Object.freeze({ access, native, recheckAt, limit })];
      }),
    ),
    native: snapshot.native,
    evidence: Object.freeze({
      source: evidence.source,
      issuedAt: evidence.issuedAt,
      revalidatedAt: evidence.revalidatedAt,
      integrity: evidence.integrity,
      observedAt,
    }),
  });
};
