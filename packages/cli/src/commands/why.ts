import type { Command } from "src/types/Command";
import { createOwnerReport } from "src/utils/createOwnerReport";
import { createUsageError } from "src/utils/createUsageError";
import { createReadingStore } from "src/utils/createReadingStore";
import { parseOwner } from "src/utils/parseOwner";
import { parseWords } from "src/utils/parseWords";

const usage = "why <owner> [team:<id> ...]";

export const why: Command = {
  usage,
  about:
    "Why somebody is in or out. Name their teams, too, if those lend them a plan.",
  run: async (words, app) => {
    const { positionals } = parseWords(words, { options: {}, usage });
    const [first, ...others] = positionals.map((word) => parseOwner(word, app));

    if (first === undefined) {
      throw createUsageError(usage);
    }

    const { store } = app.perk.options;
    const perk = app.perk.with({ store: createReadingStore(store) });
    const handle = perk.for(first, ...others);

    return createOwnerReport(first, {
      state: await handle.state(),
      explained: await handle.explain(),
    });
  },
};
