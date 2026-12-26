import { statSync } from "node:fs";
import type { ResolveHookSync } from "node:module";
import { pathToFileURL } from "node:url";

const ENDINGS = ["", ".ts", ".mts", ".js", ".mjs", "/index.ts", "/index.js"];

const isFile = (url: URL) =>
  statSync(url, { throwIfNoEntry: false })?.isFile() === true;

const findFile = (start: string) =>
  [
    ...ENDINGS.map((ending) => `${start}${ending}`),
    start.replace(/\.(m?)js$/, ".$1ts"),
  ]
    .map((url) => new URL(url))
    .find(isFile)?.href;

export const createResolve =
  (findPaths: (specifier: string) => string[]): ResolveHookSync =>
  (specifier, context, next) => {
    const { parentURL: parent = "" } = context;

    if (!parent.startsWith("file:") || parent.includes("/node_modules/")) {
      return next(specifier, context);
    }

    const starts = /^\.{1,2}(?:\/|$)/.test(specifier)
      ? [new URL(specifier, parent).href]
      : findPaths(specifier).map((path) => pathToFileURL(path).href);

    const [found = specifier] = starts.flatMap(
      (start) => findFile(start) ?? [],
    );

    return next(found, context);
  };
