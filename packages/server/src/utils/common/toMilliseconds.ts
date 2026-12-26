import type { Duration } from "@priemskiyyy/relay";

import { DAY, HOUR, MINUTE, SECOND } from "src/utils/constants/time";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";

const UNITS: ReadonlyMap<string, number> = new Map([
  ["ms", 1],
  ["s", SECOND],
  ["m", MINUTE],
  ["h", HOUR],
  ["d", DAY],
]);

export const toMilliseconds = (duration: Duration): number => {
  const [, value = "", unit = ""] =
    /^(\d+(?:\.\d+)?)([a-z]+)$/.exec(duration) ?? [];

  const length = UNITS.get(unit);

  if (length === undefined) {
    throw createConfigurationError(
      `"${duration}" is not a duration. Write "90s", "5m", "1h" or "30d".`,
    );
  }

  return Number.parseFloat(value) * length;
};
