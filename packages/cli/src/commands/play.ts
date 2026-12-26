import type { App } from "src/types/App";
import type { Command } from "src/types/Command";
import type { Verb } from "src/types/Verb";
import { acts } from "src/utils/acts";
import { CommandError } from "src/utils/CommandError";
import { createOwnerReport } from "src/utils/createOwnerReport";
import { createUsageError } from "src/utils/createUsageError";
import { parseBuyOptions } from "src/utils/parseBuyOptions";
import { parseChoice } from "src/utils/parseChoice";
import { parseOwner } from "src/utils/parseOwner";
import { parseWords } from "src/utils/parseWords";

const usage =
  "play <owner> <what happens> [plan or owner] [--at <shop>] [--of <plan>] [--every <30d> | --for-ever] [--trial <7d>] [--family] [--test]";

const VERBS = Object.keys(acts).join(", ");

const ONLY_FOR_BUY = ["every", "trial", "for-ever", "family", "test"];

const isVerb = (word: string): word is Verb => Object.hasOwn(acts, word);

const getPlayground = ({ playground }: App) => {
  if (playground === null) {
    throw new CommandError(
      "There is no playground. Export one from perk.config, on your own machine only: createPlayground(perk.with({ store: memory() })) of @priemskiyyy/perk-server/play.",
    );
  }

  return playground;
};

export const play: Command = {
  usage,
  about: `Lets something happen to somebody, only on your machine: the shop says so from then on, and your server gets its webhook. What can happen: ${VERBS}.`,
  run: async (words, app) => {
    const playground = getPlayground(app);

    const { positionals, values } = parseWords(words, {
      usage,
      options: {
        at: { type: "string" },
        of: { type: "string" },
        every: { type: "string" },
        trial: { type: "string" },
        "for-ever": { type: "boolean" },
        family: { type: "boolean" },
        test: { type: "boolean" },
      },
    });

    const [who, verb, word, ...more] = positionals;

    if (who === undefined || verb === undefined || more.length > 0) {
      throw createUsageError(usage);
    }

    if (!isVerb(verb)) {
      throw new CommandError(
        `"${verb}" cannot happen here. What can happen: ${VERBS}.`,
      );
    }

    const unused = (verb === "buy" ? ["of"] : ONLY_FOR_BUY).find((name) =>
      Object.hasOwn(values, name),
    );

    if (unused !== undefined) {
      throw new CommandError(`--${unused} is not for ${verb}.`);
    }

    const owner = parseOwner(who, playground);
    const customer = playground.customer(owner);

    await acts[verb]({
      playground,
      customer,
      word,
      choice: parseChoice(values, playground),
      options: parseBuyOptions(values),
    });

    await customer.refresh();

    const report = createOwnerReport(owner, {
      state: await customer.state(),
      explained: await customer.explain(),
    });

    return {
      ...report,
      lines: [
        ...report.lines,
        "",
        "Your server took the webhook. If nothing changes there, its worker does not run.",
      ],
    };
  },
};
