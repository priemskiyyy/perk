import type { PerkEntitlement } from "@priemskiyyy/perk";
import type { MaybeRefOrGetter } from "vue";

import { useNamedHandle } from "src/composables/internal/useNamedHandle";
import type { RegisteredKey } from "src/types/Register";

export const useEntitlementHandle = (
  source: MaybeRefOrGetter<PerkEntitlement<unknown> | RegisteredKey>,
) => useNamedHandle(source, (perk, name) => perk.entitlement(name));
