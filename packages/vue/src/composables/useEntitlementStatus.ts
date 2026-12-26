import type { PerkEntitlement, PerkStatus } from "@priemskiyyy/perk";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { useEntitlementHandle } from "src/composables/internal/useEntitlementHandle";
import { useObservableValue } from "src/composables/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";
import { IDLE_PERK_STATUS } from "src/utils/constants/status";

/**
 * Observes the status behind one entitlement, which every entitlement of its
 * Perk shares, so it changes when a refresh starts or ends. Pass a handle or
 * a registered name. On the server and until the component is mounted it
 * reads `idle`.
 *
 * @example
 * ```ts
 * const status = useEntitlementStatus(perk.entitlement("premium"));
 * const refreshing = computed(() => status.value.state === "ready" && status.value.refreshing);
 * ```
 */
export const useEntitlementStatus = (
  source: MaybeRefOrGetter<PerkEntitlement<unknown> | RegisteredKey>,
): ComputedRef<PerkStatus> => {
  const handle = useEntitlementHandle(source);

  return useObservableValue<PerkStatus>(
    () => handle().status,
    IDLE_PERK_STATUS,
  );
};
