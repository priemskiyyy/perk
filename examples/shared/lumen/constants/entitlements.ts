import type { EntitlementInfo } from "examples/shared/lumen/types/EntitlementInfo";
import type { EntitlementName } from "examples/shared/lumen/types/EntitlementName";

export const ENTITLEMENTS: Record<EntitlementName, EntitlementInfo> = {
  pro: {
    label: "Lumen Pro",
    description: "Film and Noir filters",
    providerKey: "pro",
  },
  exports: {
    label: "HD exports",
    description: "Exports at full resolution",
    providerKey: "hd_exports",
  },
};

export const ENTITLEMENT_NAMES: EntitlementName[] = ["pro", "exports"];
