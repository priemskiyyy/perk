import type { PerkEntitlement } from "@priemskiyyy/perk";

import { useEntitlementHandle } from "src/hooks/internal/useEntitlementHandle";
import { useObservableValue } from "src/hooks/internal/useObservableValue";
import type {
  RegisteredKey,
  RegisteredNativeEntitlement,
} from "src/types/Register";

const getServerNativeEntitlement = () => null;

/**
 * Observes the provider's own record for one entitlement, such as a
 * RevenueCat `PurchasesEntitlementInfo`, typed by the adapter. It is `null`
 * until a snapshot is accepted, while the subject switches, and on the
 * server. Use it for provider-specific details like a renewal date; decide
 * access with `useEntitlement`.
 *
 * @example
 * ```ts
 * const info = useNativeEntitlement(perk.entitlement("premium"));
 * const renews = info?.willRenew;
 * ```
 */
export function useNativeEntitlement<TNativeEntitlement>(
  handle: PerkEntitlement<TNativeEntitlement>,
): TNativeEntitlement | null;

export function useNativeEntitlement(
  key: RegisteredKey,
): RegisteredNativeEntitlement | null;

export function useNativeEntitlement(
  source: PerkEntitlement<unknown> | RegisteredKey,
): unknown {
  return useObservableValue(
    useEntitlementHandle(source).native,
    getServerNativeEntitlement,
  );
}
