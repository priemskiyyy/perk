import type { PerkEntitlement } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useNamedHandle } from "src/primitives/internal/useNamedHandle";
import type { RegisteredKey } from "src/types/Register";

type EntitlementSource = PerkEntitlement<unknown> | RegisteredKey;

export const useEntitlementHandle = (
  source: EntitlementSource | Accessor<EntitlementSource>,
) =>
  useNamedHandle(
    () => (typeof source === "function" ? source() : source),
    (perk, name) => perk.entitlement(name),
  );
