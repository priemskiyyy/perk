import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));

const PAGES = [
  "packages/server/README.md",
  "packages/cli/README.md",
  "docs/purchases.md",
  "docs/writing-a-shop.md",
];

const SAMPLE =
  /(?:<!-- (?<file>examples\/server\/[^ ]+) -->\n\n)?```(?<language>tsx?)\n(?<code>[\s\S]*?)```/g;

const toLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .join("\n");

const problems = PAGES.flatMap((page) => {
  const text = readFileSync(path.join(root, page), "utf8");
  const samples = [...text.matchAll(SAMPLE)];

  assert.ok(samples.length > 0, `${page} has no samples`);

  return samples.flatMap(({ index, groups: { file, code } }) => {
    const line = text.slice(0, index).split("\n").length;

    if (file === undefined) {
      return [`${page}:${line} does not say which file it is from`];
    }

    if (!existsSync(path.join(root, file))) {
      return [`${page}:${line} is from ${file}, which does not exist`];
    }

    const source = `\n${toLines(readFileSync(path.join(root, file), "utf8"))}\n`;

    if (source.includes(`\n${toLines(code)}\n`)) {
      return [];
    }

    return [`${page}:${line} is not what ${file} says`];
  });
});

assert.deepEqual(problems, [], problems.join("\n"));

console.log(`Every sample of ${PAGES.join(", ")} is in the example.`);
