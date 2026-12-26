import { inject } from "vue";
import type { ComputedRef } from "vue";

import { getMissingProviderError } from "src/composables/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";
import { PERK_CONTEXT } from "src/utils/constants/perkContext";

/**
 * Returns the nearest provider's Perk as a ref that follows the provider, and
 * throws when there is none. Reading it starts nothing. Augment `Register` to
 * type it.
 *
 * @example
 * ```ts
 * const perk = usePerk();
 *
 * const handleRestoreClick = () => restorePurchases().then(perk.value.refresh);
 * ```
 */
export const usePerk = (): ComputedRef<RegisteredPerk> => {
  const perk = inject(PERK_CONTEXT, undefined);

  if (perk === undefined) {
    throw getMissingProviderError();
  }

  return perk;
};
