import type { PerkDiagnostics } from "@priemskiyyy/perk";

import type { DevtoolsDecision } from "src/types/internal/DevtoolsDecision";

export const getEntitlementDecisions = ({
  entitlements,
}: PerkDiagnostics): DevtoolsDecision[] =>
  entitlements.map((entitlement) => ({
    ...entitlement,
    text: entitlement.access,
  }));
