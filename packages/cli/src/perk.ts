import { createTerminal } from "src/utils/createTerminal";
import { runCli } from "src/utils/runCli";

const code = await runCli(process.argv.slice(2), createTerminal(process.cwd()));

process.stdout.write("", () => {
  process.exit(code);
});
