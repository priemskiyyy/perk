import type { PerkLimit } from "@priemskiyyy/perk";

import { getPerk } from "src/context/getPerk";
import type { RegisteredLimitKey } from "src/types/Register";

export const getLimitHandle = (
  source: PerkLimit<unknown> | RegisteredLimitKey,
): PerkLimit<unknown> => {
  if (typeof source !== "string") {
    return source;
  }

  return getPerk().limit(source);
};
