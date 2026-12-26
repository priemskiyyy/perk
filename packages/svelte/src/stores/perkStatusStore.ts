import type { PerkStatus } from "@priemskiyyy/perk";
import type { Readable } from "svelte/store";

import { getPerk } from "src/context/getPerk";
import { observableStore } from "src/stores/internal/observableStore";

/**
 * A readable store of the Perk published with `setPerk`: `idle`, `loading`,
 * `ready`, `error` or `disposed`. It observes only, and never starts or
 * refreshes anything. Create it while a component initializes.
 *
 * @example
 * ```ts
 * const state = perkStatusStore((status) => status.state);
 * ```
 */
export function perkStatusStore(): Readable<PerkStatus>;

export function perkStatusStore<TSelection>(
  select: (status: PerkStatus) => TSelection,
): Readable<TSelection>;

export function perkStatusStore(
  select?: (status: PerkStatus) => unknown,
): Readable<unknown> {
  return observableStore(getPerk().status, select);
}
