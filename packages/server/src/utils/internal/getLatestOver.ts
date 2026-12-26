import type { OverHeld } from "src/types/OverHeld";

export const getLatestOver = <TPlan extends string>(
  overs: readonly OverHeld<TPlan>[],
): OverHeld<TPlan>[] =>
  [...overs]
    .sort((one, other) => (other.at?.getTime() ?? 0) - (one.at?.getTime() ?? 0))
    .slice(0, 1);
