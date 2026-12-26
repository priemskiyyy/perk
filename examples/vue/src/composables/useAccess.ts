import type { EntitlementAccess } from "@priemskiyyy/perk";
import { useEntitlement } from "@priemskiyyy/perk-vue";
import { computed } from "vue";
import type { ComputedRef } from "vue";

import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export const useAccess = (): ComputedRef<
  Record<EntitlementName, EntitlementAccess>
> => {
  const pro = useEntitlement("pro");
  const exports = useEntitlement("exports");

  return computed(() => ({ pro: pro.value, exports: exports.value }));
};
