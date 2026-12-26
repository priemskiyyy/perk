import type { EntitlementAccess } from "@priemskiyyy/perk";
import { useEntitlement } from "@priemskiyyy/perk-react";

import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export const useAccess = (): Record<EntitlementName, EntitlementAccess> => ({
  pro: useEntitlement("pro"),
  exports: useEntitlement("exports"),
});
