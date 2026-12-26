import type { EntitlementAccess, LimitAmount } from "@priemskiyyy/perk";

export const getAmountAccess = (
  amount: LimitAmount | "unknown",
): EntitlementAccess => {
  if (amount === "unknown") {
    return "unknown";
  }

  return amount === 0 ? "denied" : "granted";
};
