import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";
import { getOverdueSince } from "src/utils/internal/getOverdueSince";

export const createAcceptedSnapshot = <TNativeSnapshot, TNativeEntitlement>(
  snapshot: AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>,
  keys: readonly string[],
  observedAt: number,
  previous: AcceptedSnapshot<unknown, unknown> | null,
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

        const overdueSince = getOverdueSince({
          key,
          next: { access, recheckAt },
          previous,
          observedAt,
        });

        return [
          key,
          Object.freeze({ access, native, recheckAt, limit, overdueSince }),
        ];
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
