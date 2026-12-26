import type { EntitlementAccess, LimitAmount } from "@priemskiyyy/perk";

export const getLimitAccess = (
  used: number,
  amount: LimitAmount | "unknown",
): EntitlementAccess => {
  if (amount === "unknown") {
    return "unknown";
  }

  return amount === "unlimited" || used < amount ? "granted" : "denied";
};
