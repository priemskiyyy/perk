import { existsSync } from "node:fs";
import nodeModule from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createPathsMatcher, getTsconfig } from "get-tsconfig";

import { CommandError } from "src/utils/CommandError";
import { createResolve } from "src/utils/createResolve";

const NAMES = ["ts", "mts", "js", "mjs"].map(
  (ending) => `perk.config.${ending}`,
);

const listNoPaths = () => [];

const findConfig = (folder: string, name: string | null): string => {
  const names = name === null ? NAMES : [name];
  const file = names.map((one) => path.resolve(folder, one)).find(existsSync);

  if (file === undefined) {
    throw new CommandError(
      `There is no ${names[0]} in ${folder}. \`perk --help\` shows one.`,
    );
  }

  return file;
};

export const loadConfig = async (
  folder: string,
  name: string | null,
): Promise<object> => {
  const file = findConfig(folder, name);

  const tsconfig = getTsconfig(folder);
  const findPaths = tsconfig === null ? null : createPathsMatcher(tsconfig);

  if (process.versions["bun"] === undefined) {
    nodeModule.registerHooks({
      resolve: createResolve(findPaths ?? listNoPaths),
    });
  }

  try {
    const config: object = await import(pathToFileURL(file).href);

    return config;
  } catch (error) {
    throw new CommandError(
      `${path.basename(file)} cannot be loaded: ${error instanceof Error ? error.message : `${error}`}\nIf your app needs more than Node to run, such as tsx, say so: NODE_OPTIONS="--import tsx" pnpm exec perk`,
      { cause: error },
    );
  }
};
