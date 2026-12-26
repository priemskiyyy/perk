import { useContext } from "react";

import { PerkContext } from "src/context/PerkContext";
import { getMissingProviderError } from "src/hooks/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";

/**
 * Returns the nearest provider's Perk, and throws when there is none. Reading
 * it starts nothing. Augment `Register` to type it.
 *
 * @example
 * ```ts
 * const perk = usePerk();
 *
 * const handleRestorePress = () => restorePurchases().then(perk.refresh);
 * ```
 */
export const usePerk = (): RegisteredPerk => {
  const perk = useContext(PerkContext);

  if (perk === undefined) {
    throw getMissingProviderError();
  }

  return perk;
};
