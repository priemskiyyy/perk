import { check } from "src/commands/check";
import { gift } from "src/commands/gift";
import { look } from "src/commands/look";
import { play } from "src/commands/play";
import { why } from "src/commands/why";
import type { Command } from "src/types/Command";

export const commands: ReadonlyMap<string, Command> = new Map(
  Object.entries({ why, look, gift, check, play }),
);
