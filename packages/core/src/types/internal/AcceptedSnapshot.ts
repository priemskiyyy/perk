import type { AdapterIdentity } from "src/types/AdapterIdentity";
import type { EntitlementEvidence } from "src/types/EntitlementEvidence";
import type { AcceptedEntitlement } from "src/types/internal/AcceptedEntitlement";

export type AcceptedSnapshot<TNativeSnapshot, TNativeEntitlement> = {
  readonly identity: AdapterIdentity;
  readonly entitlements: ReadonlyMap<
    string,
    AcceptedEntitlement<TNativeEntitlement>
  >;
  readonly native: TNativeSnapshot;
  readonly evidence: EntitlementEvidence;
};
