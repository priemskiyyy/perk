import type { Held } from "src/types/Held";
import { getUntil } from "src/utils/internal/getUntil";

export const isUnconfirmed = (
  held: Held,
  {
    asked,
    now,
    lateRenewal,
  }: { asked: number; now: number; lateRenewal: number },
): boolean => {
  if (held.status === "over" || held.ends?.then !== "renews") {
    return false;
  }

  const until = getUntil(held, lateRenewal);

  return until !== null && asked < until && until <= now;
};
