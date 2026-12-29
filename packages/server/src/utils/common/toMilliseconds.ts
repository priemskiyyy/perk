import { is, ms } from "@priemskiyyy/noon";
import type { Duration } from "@priemskiyyy/relay";

import { createConfigurationError } from "src/utils/internal/createConfigurationError";

export const toMilliseconds = (duration: Duration): number => {
  if (!is.duration(duration)) {
    throw createConfigurationError(
      `"${String(duration)}" is not a duration. Write "90s", "5m", "1h" or "30d".`,
    );
  }

  return ms(duration);
};
