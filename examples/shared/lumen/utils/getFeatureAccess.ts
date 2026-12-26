import type { EntitlementAccess } from "@priemskiyyy/perk";

import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export const getFeatureAccess = (
  access: Record<EntitlementName, EntitlementAccess>,
  requires: EntitlementName | null,
): EntitlementAccess => (requires === null ? "granted" : access[requires]);
