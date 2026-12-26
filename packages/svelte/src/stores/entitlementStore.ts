import type { EntitlementAccess, PerkEntitlement } from "@priemskiyyy/perk";
import type { Readable } from "svelte/store";

import { getEntitlementHandle } from "src/stores/internal/getEntitlementHandle";
import { observableStore } from "src/stores/internal/observableStore";
import type { RegisteredKey } from "src/types/Register";

/**
 * A readable store of one entitlement's access: `unknown`, `granted` or
 * `denied`. It notifies only when that access, or the selection from it,
 * changes, not when a refresh starts or ends. Pass a handle, which needs no
 * `setPerk`, or a name the registered Perk declares. Subscribing starts
 * nothing.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const access = entitlementStore(perk.entitlement("exports"));
 * </script>
 *
 * {#if $access === "granted"}<ExportButton />{:else if $access === "denied"}<Upgrade />{/if}
 * ```
 */
export function entitlementStore(
  source: PerkEntitlement<unknown> | RegisteredKey,
): Readable<EntitlementAccess>;

export function entitlementStore<TSelection>(
  source: PerkEntitlement<unknown> | RegisteredKey,
  select: (access: EntitlementAccess) => TSelection,
): Readable<TSelection>;

export function entitlementStore(
  source: PerkEntitlement<unknown> | RegisteredKey,
  select?: (access: EntitlementAccess) => unknown,
): Readable<unknown> {
  return observableStore(getEntitlementHandle(source), select);
}
