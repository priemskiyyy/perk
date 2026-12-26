import type { ComputedRef, InjectionKey } from "vue";

import type { RegisteredPerk } from "src/types/Register";

export const PERK_CONTEXT: InjectionKey<ComputedRef<RegisteredPerk>> =
  Symbol("perk");
