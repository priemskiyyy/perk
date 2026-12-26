import { parseArgs } from "node:util";
import type { ParseArgsOptionsConfig } from "node:util";

import { CommandError } from "src/utils/CommandError";

export const parseWords = <const TOptions extends ParseArgsOptionsConfig>(
  words: string[],
  { options, usage }: { options: TOptions; usage: string },
) => {
  try {
    return parseArgs({ args: words, options, allowPositionals: true });
  } catch (error) {
    throw new CommandError(
      `${error instanceof Error ? error.message : "This cannot be read."}\nWrite: perk ${usage}`,
    );
  }
};
