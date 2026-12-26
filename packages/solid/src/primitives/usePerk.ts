import { useContext } from "solid-js";
import type { Accessor } from "solid-js";

import { PerkContext } from "src/context/PerkContext";
import { getMissingProviderError } from "src/primitives/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";

/**
 * Returns the nearest provider's Perk as an accessor that follows the
 * provider, and throws when there is none. Reading it starts nothing. Augment
 * `Register` to type it.
 *
 * @example
 * ```ts
 * const perk = usePerk();
 *
 * const handleRestoreClick = () => restorePurchases().then(perk().refresh);
 * ```
 */
export const usePerk = (): Accessor<RegisteredPerk> => {
  const perk = useContext(PerkContext);

  if (perk === undefined) {
    throw getMissingProviderError();
  }

  return perk;
};
