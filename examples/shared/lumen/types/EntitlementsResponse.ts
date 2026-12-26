import type { AdapterEvidence, AdapterIdentity } from "@priemskiyyy/perk";

import type { EntitlementRecord } from "examples/shared/lumen/types/EntitlementRecord";

export type EntitlementsResponse = {
  identity: AdapterIdentity;
  entitlements: Record<string, EntitlementRecord>;
  evidence: AdapterEvidence;
};
