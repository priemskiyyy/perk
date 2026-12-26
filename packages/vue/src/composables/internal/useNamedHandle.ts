import { inject, toValue } from "vue";
import type { MaybeRefOrGetter } from "vue";

import { getMissingProviderError } from "src/composables/internal/getMissingProviderError";
import type { RegisteredPerk } from "src/types/Register";
import { PERK_CONTEXT } from "src/utils/constants/perkContext";

export const useNamedHandle = <THandle extends object, TName extends string>(
  source: MaybeRefOrGetter<THandle | TName>,
  getHandle: (perk: RegisteredPerk, name: TName) => THandle,
) => {
  const perk = inject(PERK_CONTEXT, undefined);

  const isName = (current: THandle | TName): current is TName =>
    typeof current === "string";

  if (perk === undefined && isName(toValue(source))) {
    throw getMissingProviderError();
  }

  return () => {
    const current = toValue(source);

    if (!isName(current)) {
      return current;
    }

    if (perk === undefined) {
      throw getMissingProviderError();
    }

    return getHandle(perk.value, current);
  };
};
