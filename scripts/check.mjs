import { spawn } from "node:child_process";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

const workspace = fileURLToPath(new URL("..", import.meta.url));

const CHECK = [
  ["build"],
  ["lint:typescript", "test:samples", "test:unit"],
  ["lint:prettier", "lint:eslint", "test:lint", "test:postgres"],
];

const RELEASE = [
  ["verify:release", "lint:docs", "build:docs"],
  ["verify:docs", "test:package"],
  ["test:examples"],
];

const run = (name) =>
  new Promise((resolve) => {
    const start = performance.now();
    const output = [];
    const child = spawn("pnpm", ["--silent", "run", name], { cwd: workspace });

    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding("utf8").on("data", (text) => output.push(text));
    }

    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1_000).toFixed(1);

      if (code === 0) {
        console.log(`ok     ${name} (${seconds}s)`);
      } else {
        console.log(
          `FAILED ${name} (${seconds}s)\n${output.join("").trimEnd()}`,
        );
      }

      resolve(code === 0);
    });
  });

const isRelease = process.argv.includes("--release");
const answers = [];

for (const names of isRelease ? [...CHECK, ...RELEASE] : CHECK) {
  answers.push(...(await Promise.all(names.map(run))));
}

if (answers.includes(false)) {
  console.error("\nSomething failed. Look above.");
  process.exit(1);
}

console.log(`\nAll ${answers.length} checks passed.`);
