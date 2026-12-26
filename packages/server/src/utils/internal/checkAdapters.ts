import type { Catalog } from "src/types/internal/Catalog";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { TAKEN_NAMES } from "src/utils/constants/names";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";

export const checkAdapters = (
  adapters: ReadonlyMap<string, ServerEntitlementAdapter>,
  { plans }: Pick<Catalog, "plans">,
): void => {
  for (const [name, adapter] of adapters) {
    if (isKeyOf(TAKEN_NAMES, name)) {
      throw createConfigurationError(
        `"${name}" is a word of perk-server already, so no adapter can have this name.`,
      );
    }

    const forgotten = [...plans.keys()].find(
      (plan) => !Object.hasOwn(adapter.plans, plan),
    );

    if (forgotten !== undefined) {
      throw createConfigurationError(
        `The adapter "${name}" does not say how "${forgotten}" is sold. Write null if it is not.`,
      );
    }
  }
};
