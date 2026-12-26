import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const JOBS = /- node: "(?<node>[^"]+)"\s+react: "(?<react>[^"]+)"/g;

const workspace = fileURLToPath(new URL("..", import.meta.url));

const workflow = readFileSync(
  path.join(workspace, ".github/workflows/packages.test.yml"),
  "utf8",
);

const jobs = [...workflow.matchAll(JOBS)].map(({ groups }) => groups);

const check = ({ node, react }, script) => {
  const home = mkdtempSync(path.join(tmpdir(), "perk-check-"));
  const checkout = path.join(home, "perk");
  const tools = path.join(home, "tools");

  const env = {
    ...process.env,
    CI: "true",
    PATH: `${path.join(tools, "node_modules/.bin")}${path.delimiter}${process.env.PATH}`,
  };

  const run = (command, args, cwd) => {
    const { status } = spawnSync(command, args, {
      cwd,
      env,
      stdio: ["ignore", "inherit", "inherit"],
    });

    if (status !== 0) {
      throw new Error(`${command} ${args.join(" ")} failed`);
    }
  };

  console.log(`\nNode ${node} and React ${react}: pnpm ${script}\n`);

  try {
    run("npm", ["install", "--silent", "--prefix", tools, `node@${node}`]);
    run("git", ["clone", "--quiet", workspace, checkout]);
    run("node", ["--version"], checkout);
    run("pnpm", ["--silent", "install", "--frozen-lockfile"], checkout);
    run(
      "pnpm",
      [
        ...["--silent", "add", "--save-dev", "--workspace-root"],
        ...["--ignore-scripts", `react@${react}`, `react-dom@${react}`],
      ],
      checkout,
    );
    run("pnpm", ["--silent", script], checkout);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
};

const [oldest, newest] = jobs;

check(oldest, "check");
check(newest, "check:release");
