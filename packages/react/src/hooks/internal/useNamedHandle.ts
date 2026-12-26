import { useContext } from "react";

import { PerkContext } from "src/context/PerkContext";
import { getMissingProviderError } from "src/hooks/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";

export const useNamedHandle = <THandle extends object, TName extends string>(
  source: THandle | TName,
  getHandle: (perk: RegisteredPerk, name: TName) => THandle,
): THandle => {
  const perk = useContext(PerkContext);

  if (typeof source !== "string") {
    return source;
  }

  if (perk === undefined) {
    throw getMissingProviderError();
  }

  return getHandle(perk, source);
};
