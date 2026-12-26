import type { App } from "src/types/App";
import { CommandError } from "src/utils/CommandError";

export const parsePlan = (
  word: string | undefined,
  { perk }: Pick<App, "perk">,
): string => {
  const plans = Object.keys(perk.options.plans).filter(
    (name) => name !== "free",
  );

  if (word === undefined || !plans.includes(word)) {
    throw new CommandError(
      `${word === undefined ? "Name a plan." : `There is no plan "${word}".`} There are: ${plans.join(", ")}.`,
    );
  }

  return word;
};
