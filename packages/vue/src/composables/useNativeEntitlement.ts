import type { PerkEntitlement } from "@priemskiyyy/perk";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

import { useEntitlementHandle } from "src/composables/internal/useEntitlementHandle";
import { useObservableValue } from "src/composables/internal/useObservableValue";
import type {
  RegisteredKey,
  RegisteredNativeEntitlement,
} from "src/types/Register";

/**
 * Observes the provider's own record for one entitlement, such as a
 * RevenueCat `PurchasesEntitlementInfo`, typed by the adapter. It is `null`
 * until a snapshot is accepted, while the subject switches, on the server and
 * until the component is mounted. Use it for provider-specific details like a
 * renewal date; decide access with `useEntitlement`.
 *
 * @example
 * ```ts
 * const info = useNativeEntitlement(perk.entitlement("premium"));
 * const renews = computed(() => info.value?.willRenew);
 * ```
 */
export function useNativeEntitlement<TNativeEntitlement>(
  handle: MaybeRefOrGetter<PerkEntitlement<TNativeEntitlement>>,
): ComputedRef<TNativeEntitlement | null>;

export function useNativeEntitlement(
  key: MaybeRefOrGetter<RegisteredKey>,
): ComputedRef<RegisteredNativeEntitlement | null>;

export function useNativeEntitlement(
  source: MaybeRefOrGetter<PerkEntitlement<unknown> | RegisteredKey>,
): ComputedRef<unknown> {
  const handle = useEntitlementHandle(source);

  return useObservableValue<unknown>(() => handle().native, null);
}
