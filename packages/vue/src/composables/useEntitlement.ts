import type { EntitlementAccess, PerkEntitlement } from "@priemskiyyy/perk";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { useEntitlementHandle } from "src/composables/internal/useEntitlementHandle";
import { useObservableValue } from "src/composables/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";

/**
 * Observes one entitlement's access: `unknown`, `granted` or `denied`. It
 * changes only when that access changes, not when a refresh starts or ends.
 * Pass a handle, which needs no provider, or a name the registered Perk
 * declares, as a value, a ref or a getter. On the server and until the
 * component is mounted it reads `unknown`.
 *
 * @example
 * ```ts
 * const access = useEntitlement(perk.entitlement("exports"));
 * const locked = computed(() => access.value === "denied");
 * ```
 */
export const useEntitlement = (
  source: MaybeRefOrGetter<PerkEntitlement<unknown> | RegisteredKey>,
): ComputedRef<EntitlementAccess> =>
  useObservableValue<EntitlementAccess>(
    useEntitlementHandle(source),
    "unknown",
  );
