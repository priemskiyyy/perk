import { untrack, useContext } from "solid-js";
import type { Accessor } from "solid-js";

import { PerkContext } from "src/context/PerkContext";
import { getMissingProviderError } from "src/primitives/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";

export const useNamedHandle = <THandle extends object, TName extends string>(
  read: Accessor<THandle | TName>,
  getHandle: (perk: RegisteredPerk, name: TName) => THandle,
) => {
  const perk = useContext(PerkContext);

  const isName = (current: THandle | TName): current is TName =>
    typeof current === "string";

  if (perk === undefined && isName(untrack(read))) {
    throw getMissingProviderError();
  }

  return () => {
    const current = read();

    if (!isName(current)) {
      return current;
    }

    if (perk === undefined) {
      throw getMissingProviderError();
    }

    return getHandle(perk(), current);
  };
};
