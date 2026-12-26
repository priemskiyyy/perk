import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, test } from "vitest";

import { createResolve } from "src/utils/createResolve";

const folder = mkdtempSync(path.join(tmpdir(), "perk-resolve-"));
const toUrl = (file: string) => pathToFileURL(path.join(folder, file)).href;

for (const file of [
  "perk.ts",
  "old.js",
  "part/index.ts",
  "src/deep.ts",
  "node_modules/a/perk.ts",
]) {
  mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
  writeFileSync(path.join(folder, file), "");
}

afterAll(() => {
  rmSync(folder, { recursive: true });
});

const resolve = (specifier: string, parent = toUrl("perk.config.ts")) => {
  const hook = createResolve((name) =>
    name.startsWith("src/")
      ? [path.join(folder, "nowhere", name), path.join(folder, name)]
      : [],
  );

  return hook(
    specifier,
    { parentURL: parent, conditions: [], importAttributes: {} },
    (url) => ({ url, shortCircuit: true }),
  ).url;
};

describe("createResolve", () => {
  test.each([
    ["./perk", "perk.ts"],
    ["./perk.ts", "perk.ts"],
    ["./perk.js", "perk.ts"],
    ["./old", "old.js"],
    ["./part", "part/index.ts"],
    ["src/deep", "src/deep.ts"],
  ])("%s is %s", (specifier, file) => {
    expect(resolve(specifier)).toBe(toUrl(file));
  });

  test.each(["hono", "node:fs", "./nowhere", "src/nowhere"])(
    "%s is left to Node",
    (specifier) => {
      expect(resolve(specifier)).toBe(specifier);
    },
  );

  test("code without a file has no neighbours", () => {
    expect(resolve("./perk", "data:text/javascript,")).toBe("./perk");
  });

  test("packages find their files themselves", () => {
    expect(resolve("./perk", toUrl("node_modules/a/index.js"))).toBe("./perk");
  });
});
