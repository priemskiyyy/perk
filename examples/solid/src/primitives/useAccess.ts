import type { EntitlementAccess } from "@priemskiyyy/perk";
import { useEntitlement } from "@priemskiyyy/perk-solid";
import type { Accessor } from "solid-js";

import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export const useAccess = (): Accessor<
  Record<EntitlementName, EntitlementAccess>
> => {
  const pro = useEntitlement("pro");
  const exports = useEntitlement("exports");

  return () => ({ pro: pro(), exports: exports() });
};
