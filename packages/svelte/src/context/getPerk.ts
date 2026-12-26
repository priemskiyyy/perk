import { getContext } from "svelte";

import { getMissingProviderError } from "src/context/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";
import { PERK_CONTEXT } from "src/utils/constants/perkContext";

/**
 * Returns the Perk a component above published with `setPerk`, and throws
 * when there is none. Call it while a component initializes. Reading it
 * starts nothing. Augment `Register` to type it.
 *
 * @example
 * ```ts
 * const perk = getPerk();
 *
 * const handleRestoreClick = () => restorePurchases().then(perk.refresh);
 * ```
 */
export const getPerk = (): RegisteredPerk => {
  const perk = getContext<(() => RegisteredPerk) | undefined>(PERK_CONTEXT);

  if (perk === undefined) {
    throw getMissingProviderError();
  }

  return perk();
};
