import type { PerkEntitlement } from "@priemskiyyy/perk";
import type { Readable } from "svelte/store";

import { getEntitlementHandle } from "src/stores/internal/getEntitlementHandle";
import { observableStore } from "src/stores/internal/observableStore";
import type {
  RegisteredKey,
  RegisteredNativeEntitlement,
} from "src/types/Register";

/**
 * A readable store of the provider's own record for one entitlement, such as
 * a RevenueCat `PurchasesEntitlementInfo`, typed by the adapter. It is `null`
 * until a snapshot is accepted and while the subject switches. Use it for
 * provider-specific details like a renewal date; decide access with
 * `entitlementStore`.
 *
 * @example
 * ```ts
 * const info = nativeEntitlementStore(perk.entitlement("premium"));
 * const renews = derived(info, ($info) => $info?.willRenew);
 * ```
 */
export function nativeEntitlementStore<TNativeEntitlement>(
  handle: PerkEntitlement<TNativeEntitlement>,
): Readable<TNativeEntitlement | null>;

export function nativeEntitlementStore(
  key: RegisteredKey,
): Readable<RegisteredNativeEntitlement | null>;

export function nativeEntitlementStore(
  source: PerkEntitlement<unknown> | RegisteredKey,
): Readable<unknown> {
  return observableStore(getEntitlementHandle(source).native);
}
