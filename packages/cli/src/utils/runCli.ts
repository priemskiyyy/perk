import type { Terminal } from "src/types/Terminal";
import { CommandError } from "src/utils/CommandError";
import { commands } from "src/utils/commands";
import { createUsage } from "src/utils/createUsage";
import { readApp } from "src/utils/readApp";
import { takeConfig } from "src/utils/takeConfig";

const JSON_FLAG = "--json";

const runCommand = async (given: string[], { load }: Terminal) => {
  const { config, words: rest } = takeConfig(given);
  const [name = "", ...words] = rest;
  const command = commands.get(name);

  if (command === undefined) {
    throw new CommandError(
      `There is no command "${name}". There are: ${[...commands.keys()].join(", ")}.`,
    );
  }

  return command.run(words, readApp(await load(config)));
};

export const runCli = async (
  given: string[],
  terminal: Terminal,
): Promise<number> => {
  const words = given.filter((word) => word !== JSON_FLAG);
  const isJson = words.length < given.length;

  if (words.length === 0 || words.includes("--help")) {
    terminal.say(createUsage());

    return 0;
  }

  try {
    const { code, lines, json } = await runCommand(words, terminal);

    terminal.say(isJson ? JSON.stringify(json, null, 2) : lines.join("\n"));

    return code;
  } catch (error) {
    const message = error instanceof Error ? error.message : `${error}`;

    if (isJson) {
      terminal.say(JSON.stringify({ error: message }, null, 2));
    } else {
      terminal.complain(`perk: ${message}`);
    }

    return 2;
  }
};
