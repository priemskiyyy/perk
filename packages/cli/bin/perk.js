#!/usr/bin/env node
import { existsSync } from "node:fs";

const program = new URL("../dist/perk.js", import.meta.url);

if (!existsSync(program)) {
  process.stderr.write(
    "The perk command is not built yet. Run `pnpm build` in its repository.\n",
  );
  process.exit(1);
}

await import(program.href);
