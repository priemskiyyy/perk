import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { clearTimeout, setTimeout } from "node:timers";
import { fileURLToPath } from "node:url";

import { MUTANTS } from "./mutants.mjs";

const PATIENCE = 120_000;
const POSTGRES = "packages/server/src/postgres/";

const workspace = fileURLToPath(new URL("..", import.meta.url));
const locate = (file) => path.join(workspace, file);
const [wanted = ""] = process.argv.slice(2);

const listProjects = (file) => {
  const [, name] = /^packages\/(?:adapters\/)?([^/]+)\//.exec(file);

  return file.startsWith(POSTGRES) ? [name, `${name}-postgres`] : [name];
};

const run = (mode, projects, mutant) =>
  new Promise((resolve) => {
    const child = spawn(
      "node_modules/.bin/vitest",
      [
        ...mode,
        "--run",
        ...["--root", "."],
        ...["--config", "scripts/mutate.config.mjs"],
        ...["--maxWorkers", "1"],
        ...(mutant === null ? ["--reporter", "minimal"] : ["--bail", "1"]),
        "--passWithNoTests",
        ...projects.flatMap((project) => ["--project", project]),
      ],
      {
        cwd: workspace,
        env: { ...process.env, PERK_MUTANT: JSON.stringify(mutant) },
        // Nobody expects a red test before a mistake is planted, so it says its name.
        stdio: mutant === null ? "inherit" : "ignore",
        detached: true,
      },
    );

    const timer = setTimeout(() => {
      if (mutant === null) {
        console.error(`${projects.join()} took over ${PATIENCE / 1_000} s.`);
      }

      process.kill(-child.pid, "SIGKILL");
    }, PATIENCE);

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
  });

const isMissed = async ({ file, find, replace }) => {
  const mutant = { file: locate(file), find, replace };
  const projects = listProjects(file);

  return (
    (await run(["related", mutant.file], projects, mutant)) &&
    run([], projects, mutant)
  );
};

const share = async (items, work) => {
  const waiting = [...items];

  const help = async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      await work(next);
    }
  };

  await Promise.all(Array.from({ length: availableParallelism() }, help));
};

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

for (const { file, find, describes } of MUTANTS) {
  const places = readFileSync(locate(file), "utf8").split(find).length - 1;

  if (places !== 1) {
    stop(
      `"${describes}" has to fit one place in ${file}, and fits ${places}:\n${find}`,
    );
  }
}

const chosen = MUTANTS.filter(({ file, describes }) =>
  `${file}: ${describes}`.includes(wanted),
);

const red = [];

await share(
  new Set(chosen.flatMap(({ file }) => listProjects(file))),
  async (project) => {
    if (!(await run([], [project], null))) {
      red.push(project);
    }
  },
);

if (red.length > 0) {
  stop(`The tests of ${red.join(", ")} fail before anything is changed.`);
}

const missed = [];

await share(chosen, async (mutant) => {
  if (await isMissed(mutant)) {
    missed.push(mutant);
    console.log(`MISSED ${mutant.file}: ${mutant.describes}`);
  }
});

if (missed.length > 0) {
  stop(`${missed.length} of ${chosen.length} mistakes were missed.`);
}

console.log(`All ${chosen.length} mistakes were noticed.`);
