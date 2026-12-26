import type { PerkStatus } from "@priemskiyyy/perk";
import type { ComputedRef } from "vue";

import { useObservableValue } from "src/composables/internal/useObservableValue";
import { usePerk } from "src/composables/usePerk";
import { IDLE_PERK_STATUS } from "src/utils/constants/status";

/**
 * Observes the provider's Perk: `idle`, `loading`, `ready`, `error` or
 * `disposed`. It observes only, and never starts or refreshes anything. On
 * the server and until the component is mounted it reads `idle`.
 *
 * @example
 * ```ts
 * const status = usePerkStatus();
 * const failed = computed(() => status.value.state === "error");
 * ```
 */
export const usePerkStatus = (): ComputedRef<PerkStatus> => {
  const perk = usePerk();

  return useObservableValue<PerkStatus>(
    () => perk.value.status,
    IDLE_PERK_STATUS,
  );
};
