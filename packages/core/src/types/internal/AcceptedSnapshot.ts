import type { AdapterEntitlement } from "src/types/AdapterEntitlement";
import type { AdapterIdentity } from "src/types/AdapterIdentity";
import type { EntitlementEvidence } from "src/types/EntitlementEvidence";

export type AcceptedSnapshot<TNativeSnapshot, TNativeEntitlement> = {
  readonly identity: AdapterIdentity;
  readonly entitlements: ReadonlyMap<
    string,
    AdapterEntitlement<TNativeEntitlement>
  >;
  readonly native: TNativeSnapshot;
  readonly evidence: EntitlementEvidence;
};
