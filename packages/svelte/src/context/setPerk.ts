import { setContext } from "svelte";

import type { RegisteredPerk } from "src/types/Register";
import { PERK_CONTEXT } from "src/utils/constants/perkContext";

/**
 * Publishes one Perk to the components below, for the stores that take an
 * entitlement name, and does nothing else: it starts nothing and disposes
 * nothing. Call it while a component initializes, with a getter so the
 * current Perk is read when a store is created.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import { setPerk } from "@priemskiyyy/perk-svelte";
 *
 *   let { perk, children } = $props();
 *
 *   setPerk(() => perk);
 * </script>
 *
 * {@render children()}
 * ```
 */
export const setPerk = (perk: () => RegisteredPerk) => {
  setContext(PERK_CONTEXT, perk);
};
