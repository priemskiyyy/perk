import type { Command } from "src/types/Command";
import { createOwnerReport } from "src/utils/createOwnerReport";
import { createUsageError } from "src/utils/createUsageError";
import { parseOwner } from "src/utils/parseOwner";
import { parseWords } from "src/utils/parseWords";
import { tellJobs } from "src/utils/tellJobs";

const usage = "look <owner>";

export const look: Command = {
  usage,
  about: "Asks every shop about somebody now.",
  run: async (words, app) => {
    const { positionals } = parseWords(words, { options: {}, usage });
    const [word, ...more] = positionals;

    if (word === undefined || more.length > 0) {
      throw createUsageError(usage);
    }

    const owner = parseOwner(word, app);
    const handle = app.perk.for(owner);

    const state = await handle.refresh();
    const { missing } = await handle.state();
    const silent = state.missing.filter((shop) => !missing.includes(shop));

    const report = createOwnerReport(owner, {
      state,
      explained: [
        ...(await handle.explain()),
        ...silent.map(
          (shop) =>
            `${shop} does not answer now. What it said before still counts.`,
        ),
      ],
    });

    return {
      ...report,
      lines: [...report.lines, "", await tellJobs(app, owner)],
    };
  },
};
