import type { PerkEntitlement, PerkStatus } from "@priemskiyyy/perk";
import type { Readable } from "svelte/store";

import { getEntitlementHandle } from "src/stores/internal/getEntitlementHandle";
import { observableStore } from "src/stores/internal/observableStore";
import type { RegisteredKey } from "src/types/Register";

/**
 * A readable store of the status behind one entitlement, which every
 * entitlement of its Perk shares, so it notifies when a refresh starts or
 * ends. Pass a handle or a registered name, and a selection to be told only
 * when it changes.
 *
 * @example
 * ```ts
 * const refreshing = entitlementStatusStore(
 *   perk.entitlement("premium"),
 *   (status) => status.state === "ready" && status.refreshing,
 * );
 * ```
 */
export function entitlementStatusStore(
  source: PerkEntitlement<unknown> | RegisteredKey,
): Readable<PerkStatus>;

export function entitlementStatusStore<TSelection>(
  source: PerkEntitlement<unknown> | RegisteredKey,
  select: (status: PerkStatus) => TSelection,
): Readable<TSelection>;

export function entitlementStatusStore(
  source: PerkEntitlement<unknown> | RegisteredKey,
  select?: (status: PerkStatus) => unknown,
): Readable<unknown> {
  return observableStore(getEntitlementHandle(source).status, select);
}
