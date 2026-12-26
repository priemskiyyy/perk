import { CheckCircle, CircleNotch, LockSimple } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import type { EntitlementAccess } from "@priemskiyyy/perk";

export const ACCESS_ICONS: Record<EntitlementAccess, Icon> = {
  unknown: CircleNotch,
  granted: CheckCircle,
  denied: LockSimple,
};
