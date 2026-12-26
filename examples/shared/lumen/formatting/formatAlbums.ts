import type { LimitAmount } from "@priemskiyyy/perk";

export const formatAlbums = (used: number, amount: LimitAmount | "unknown") => {
  if (amount === "unknown") {
    return `${used} albums`;
  }

  return amount === "unlimited"
    ? `${used} albums, as many as you like`
    : `${used} of ${amount} albums`;
};
