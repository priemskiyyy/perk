import type { PerkEntitlement } from "@priemskiyyy/perk";

import { getPerk } from "src/context/getPerk";
import type { RegisteredKey } from "src/types/Register";

export const getEntitlementHandle = (
  source: PerkEntitlement<unknown> | RegisteredKey,
): PerkEntitlement<unknown> => {
  if (typeof source !== "string") {
    return source;
  }

  return getPerk().entitlement(source);
};
