import { commands } from "src/utils/commands";

export const createUsage = (): string =>
  [
    ...Array.from(
      commands.values(),
      ({ usage, about }) => `perk ${usage}\n    ${about}`,
    ),
    "Each takes --json, for a program, and --config <file>, for another file than perk.config.ts. It ends with 0 when all is fine, with 1 when there is something to look at, and with 2 when it could not run.",
    `Beside your package.json it needs a perk.config.ts:

    import { relay } from "./src/relay";

    export { perk, playground } from "./src/perk";
    export const { perk: jobs } = relay.jobs;

\`jobs\` and \`playground\` may be missing.`,
  ].join("\n\n");
