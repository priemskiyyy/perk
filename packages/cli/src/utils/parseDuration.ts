import type { BuyOptions } from "@priemskiyyy/perk-server/play";

import { CommandError } from "src/utils/CommandError";

type Duration = NonNullable<BuyOptions["trial"]>;

const isDuration = (text: string): text is Duration =>
  /^\d+(?:ms|s|m|h|d)$/.test(text);

export const parseDuration = (text: string): Duration => {
  if (!isDuration(text)) {
    throw new CommandError(
      `"${text}" is no time. Write it like 90s, 5m, 12h or 30d.`,
    );
  }

  return text;
};
