import { is } from "@priemskiyyy/noon";
import type { BuyOptions } from "@priemskiyyy/perk-server/play";

import { CommandError } from "src/utils/CommandError";

type Duration = NonNullable<BuyOptions["trial"]>;

export const parseDuration = (text: string): Duration => {
  if (!is.duration(text)) {
    throw new CommandError(
      `"${text}" is no time. Write it like 90s, 5m, 12h or 30d.`,
    );
  }

  return text;
};
