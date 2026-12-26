import type { Terminal } from "src/types/Terminal";
import { loadConfig } from "src/utils/loadConfig";

export const createTerminal = (folder: string): Terminal => ({
  say: (text) => {
    process.stdout.write(`${text}\n`);
  },
  complain: (text) => {
    process.stderr.write(`${text}\n`);
  },
  load: (config) => loadConfig(folder, config),
});
