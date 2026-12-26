import type { LimitAmount } from "@priemskiyyy/perk";

export const formatAmount = (amount: LimitAmount | "unknown") => {
  if (amount === "unknown") {
    return "Unknown";
  }

  return amount === "unlimited" ? "Unlimited" : `${amount}`;
};
