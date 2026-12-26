import type { PerkEntitlement } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useEntitlementHandle } from "src/primitives/internal/useEntitlementHandle";
import { useObservableValue } from "src/primitives/internal/useObservableValue";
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
 * const renews = () => info()?.willRenew;
 * ```
 */
export function useNativeEntitlement<TNativeEntitlement>(
  handle:
    | PerkEntitlement<TNativeEntitlement>
    | Accessor<PerkEntitlement<TNativeEntitlement>>,
): Accessor<TNativeEntitlement | null>;

export function useNativeEntitlement(
  key: RegisteredKey | Accessor<RegisteredKey>,
): Accessor<RegisteredNativeEntitlement | null>;

export function useNativeEntitlement(
  source:
    | PerkEntitlement<unknown>
    | RegisteredKey
    | Accessor<PerkEntitlement<unknown> | RegisteredKey>,
): Accessor<unknown> {
  const handle = useEntitlementHandle(source);

  return useObservableValue<unknown>(() => handle().native, null);
}
