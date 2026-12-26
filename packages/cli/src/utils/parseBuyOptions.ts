import type { BuyOptions } from "@priemskiyyy/perk-server/play";

import { CommandError } from "src/utils/CommandError";
import { parseDuration } from "src/utils/parseDuration";

const parseEvery = ({
  every,
  isForEver,
}: {
  every: string | undefined;
  isForEver: boolean;
}): Pick<BuyOptions, "every"> => {
  if (every !== undefined && isForEver) {
    throw new CommandError("Either --every or --for-ever.");
  }

  if (isForEver) {
    return { every: null };
  }

  if (every === undefined) {
    return {};
  }

  return { every: parseDuration(every) };
};

export const parseBuyOptions = ({
  every,
  trial,
  test: isTest = false,
  family: isFamily = false,
  "for-ever": isForEver = false,
}: {
  every?: string | undefined;
  trial?: string | undefined;
  test?: boolean | undefined;
  family?: boolean | undefined;
  "for-ever"?: boolean | undefined;
}): Omit<BuyOptions, "at"> => ({
  isTest,
  by: isFamily ? "family" : "purchase",
  ...parseEvery({ every, isForEver }),
  ...(trial === undefined ? {} : { trial: parseDuration(trial) }),
});
