import type { Command } from "src/types/Command";
import { CommandError } from "src/utils/CommandError";
import { createOwnerReport } from "src/utils/createOwnerReport";
import { createUsageError } from "src/utils/createUsageError";
import { parseOwner } from "src/utils/parseOwner";
import { parsePlan } from "src/utils/parsePlan";
import { parseWords } from "src/utils/parseWords";
import { tellJobs } from "src/utils/tellJobs";

const usage =
  "gift <owner> <plan> --until <2027-01-31> | --for-ever | --revoke";

const parseDay = (text: string) => {
  const day = new Date(text);

  const isDay =
    !Number.isNaN(day.getTime()) && day.toISOString().slice(0, 10) === text;

  if (!isDay) {
    throw new CommandError(`"${text}" is no day. Write it like 2027-01-31.`);
  }

  if (day.getTime() <= Date.now()) {
    throw new CommandError(`${text} is over already.`);
  }

  return day;
};

export const gift: Command = {
  usage,
  about: "Gives somebody a plan, or takes a gift back.",
  run: async (words, app) => {
    const { positionals, values } = parseWords(words, {
      usage,
      options: {
        until: { type: "string" },
        "for-ever": { type: "boolean" },
        revoke: { type: "boolean" },
      },
    });

    const [word, name, ...more] = positionals;
    const { until, revoke, "for-ever": isForEver } = values;
    const said = [until, revoke, isForEver].filter((one) => one !== undefined);

    if (word === undefined || more.length > 0 || said.length !== 1) {
      throw createUsageError(usage);
    }

    const owner = parseOwner(word, app);
    const plan = parsePlan(name, app);
    const handle = app.perk.for(owner);

    if (revoke === true) {
      await handle.gift.revoke(plan);
    } else {
      await handle.gift.give(plan, {
        until: until === undefined ? null : parseDay(until),
      });
    }

    const report = createOwnerReport(owner, {
      state: await handle.state(),
      explained: await handle.explain(),
    });

    return {
      ...report,
      lines: [...report.lines, "", await tellJobs(app, owner)],
    };
  },
};
