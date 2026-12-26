import type { ActiveHeld } from "src/types/ActiveHeld";

export const getUntil = (
  { ends }: Pick<ActiveHeld, "ends">,
  lateRenewal: number,
): number | null => {
  if (ends === null) {
    return null;
  }

  return ends.at.getTime() + (ends.then === "renews" ? lateRenewal : 0);
};
