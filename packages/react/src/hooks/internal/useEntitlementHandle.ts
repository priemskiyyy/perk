import type { PerkEntitlement } from "@priemskiyyy/perk";

import { useNamedHandle } from "src/hooks/internal/useNamedHandle";
import type { RegisteredKey } from "src/types/Register";

export const useEntitlementHandle = (
  source: PerkEntitlement<unknown> | RegisteredKey,
) => useNamedHandle(source, (perk, name) => perk.entitlement(name));
