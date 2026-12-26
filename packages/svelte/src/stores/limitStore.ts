import type { LimitAmount, PerkLimit } from "@priemskiyyy/perk";
import type { Readable } from "svelte/store";

import { getLimitHandle } from "src/stores/internal/getLimitHandle";
import { observableStore } from "src/stores/internal/observableStore";
import type { RegisteredLimitKey } from "src/types/Register";

/**
 * A readable store of how many one limit allows: a number, `unlimited` or
 * `unknown`. It notifies only when that amount, or the selection from it,
 * changes. Pass a handle, which needs no `setPerk`, or a name the registered
 * Perk declares. Subscribing starts nothing.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   const amount = limitStore(perk.limit("widgets"));
 * </script>
 *
 * {#if typeof $amount === "number" && used >= $amount}<Upgrade />{:else if $amount !== "unknown"}<NewWidgetButton />{/if}
 * ```
 */
export function limitStore(
  source: PerkLimit<unknown> | RegisteredLimitKey,
): Readable<LimitAmount | "unknown">;

export function limitStore<TSelection>(
  source: PerkLimit<unknown> | RegisteredLimitKey,
  select: (amount: LimitAmount | "unknown") => TSelection,
): Readable<TSelection>;

export function limitStore(
  source: PerkLimit<unknown> | RegisteredLimitKey,
  select?: (amount: LimitAmount | "unknown") => unknown,
): Readable<unknown> {
  return observableStore(getLimitHandle(source), select);
}
