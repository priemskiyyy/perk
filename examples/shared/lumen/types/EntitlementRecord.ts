import type { LimitAmount } from "@priemskiyyy/perk";

import type { GrantSource } from "examples/shared/lumen/types/GrantSource";

export type EntitlementRecord = {
  access: "granted";
  recheckAt: number | null;
  source: GrantSource;
  limit?: LimitAmount;
};
