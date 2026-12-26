import { CommandError } from "src/utils/CommandError";

export const createUsageError = (usage: string) =>
  new CommandError(`Write: perk ${usage}`);
