import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const workspace = fileURLToPath(new URL("..", import.meta.url));
const artifacts = path.join(workspace, ".artifacts");
const release = path.join(artifacts, "release");
const consumer = mkdtempSync(path.join(tmpdir(), "perk-consumer-"));

const rootPackage = JSON.parse(
  readFileSync(path.join(workspace, "package.json"), "utf8"),
);

const run = (command, args, cwd = consumer) => {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 300_000,
  });

  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${result.stdout}\n${result.stderr}`,
      { cause: result.error },
    );
  }

  return result.stdout;
};

const runBeside = async (command, args, cwd) => {
  const { stdout } = await promisify(execFile)(command, args, {
    cwd,
    timeout: 300_000,
  });

  return stdout;
};

const mapBeside = async (items, map) => {
  const results = [];
  const queue = items.entries();

  await Promise.all(
    Array.from({ length: availableParallelism() }, async () => {
      for (const [index, item] of queue) {
        results[index] = await map(item);
      }
    }),
  );

  return results;
};

const write = (name, content) =>
  writeFileSync(path.join(consumer, name), content);

const json = (name, value) =>
  write(name, `${JSON.stringify(value, null, 2)}\n`);

const read = (file) =>
  readFileSync(path.join(consumer, "node_modules", file), "utf8");

const stageRelease = (name, tarball) => {
  const directory = path.join(release, name);
  const filename = path.basename(tarball);

  const checksum = createHash("sha256")
    .update(readFileSync(tarball))
    .digest("hex");

  mkdirSync(directory, { recursive: true });
  copyFileSync(tarball, path.join(directory, filename));
  writeFileSync(
    path.join(directory, "SHA256SUMS"),
    `${checksum}  ${filename}\n`,
  );
};

const packages = ["packages", "packages/adapters"].flatMap((group) =>
  readdirSync(path.join(workspace, group))
    .filter((directory) =>
      existsSync(path.join(workspace, group, directory, "package.json")),
    )
    .map((directory) => {
      const packageDirectory = path.join(workspace, group, directory);

      const manifest = JSON.parse(
        readFileSync(path.join(packageDirectory, "package.json"), "utf8"),
      );

      return { group, directory: packageDirectory, manifest };
    }),
);

const DRIZZLE = "drizzle";
const NEWEST_VITEST = "5.1.2";

const CLIENT_ENTRIES = [
  "@priemskiyyy/perk-react/dist/index.js",
  "@priemskiyyy/perk-devtools/dist/react.js",
];

const SERVER_ENTRY = "@priemskiyyy/perk-server/dist/index.js";

const NODE_FILES = [
  "@priemskiyyy/perk-cli/dist/perk.js",
  "@priemskiyyy/perk-server/dist/play.js",
];

const getProviderSdks = ({ group, manifest }, file) => {
  if (file === SERVER_ENTRY) {
    return [
      "hono",
      "effect",
      "vitest",
      "stripe",
      "@polar-sh/sdk",
      "@paddle/paddle-node-sdk",
      "dodopayments",
      "creem",
      "chargebee",
      "drizzle-orm",
      "kysely",
    ];
  }

  return group === "packages/adapters"
    ? Object.keys(manifest.peerDependenciesMeta ?? {})
    : [];
};

const findPackage = (name) =>
  packages.find(({ manifest }) => manifest.name === name);

const { devDependencies: serverTools } = findPackage(
  "@priemskiyyy/perk-server",
).manifest;

const SIBLINGS = ["@priemskiyyy/relay", "@priemskiyyy/dock"].map(
  (name) => `${name}@${serverTools[name]}`,
);

const bundles = packages.flatMap((entry) =>
  Object.values(entry.manifest.exports ?? {}).map((target) => {
    const file = path.posix.join(entry.manifest.name, target.import);

    return {
      file,
      declarations: path.posix.join(entry.manifest.name, target.types),
      client: CLIENT_ENTRIES.includes(file),
      sdks: getProviderSdks(entry, file),
    };
  }),
);

const importsFrom = (bundle, name) =>
  new RegExp(
    `^\\s*(?:import|export)[^\\n]*from\\s+"${name}|^\\s*import\\s+"${name}|import\\("${name}|require\\("${name}`,
    "m",
  ).test(bundle);

try {
  rmSync(release, { recursive: true, force: true });
  mkdirSync(artifacts, { recursive: true });

  const tarballs = await mapBeside(
    packages,
    async ({ directory, manifest }) => {
      process.stdout.write(
        await runBeside("pnpm", ["exec", "publint", directory], workspace),
      );

      const [packed] = JSON.parse(
        await runBeside(
          "npm",
          [
            "pack",
            "--ignore-scripts",
            "--json",
            "--pack-destination",
            artifacts,
          ],
          directory,
        ),
      );

      assert(packed.files.some((file) => file.path === "README.md"));
      assert(packed.files.some((file) => file.path === "LICENSE"));
      assert(
        !manifest.devDependencies?.["@priemskiyyy/noon"] ||
          packed.files.some((file) => file.path === "dist/noon/LICENSE"),
        `${manifest.name} bundles Noon without its license.`,
      );
      assert(!packed.files.some((file) => file.path.startsWith("src/")));
      assert(
        !packed.files.some((file) =>
          /\.(test|fixture|contracts)\./.test(file.path),
        ),
      );

      for (const field of ["dependencies", "peerDependencies"]) {
        for (const [name, range] of Object.entries(manifest[field] ?? {})) {
          assert(
            !String(range).startsWith("workspace:"),
            `${manifest.name} publishes ${name} as ${range}.`,
          );
        }
      }

      const tarball = path.join(artifacts, packed.filename);

      stageRelease(packed.name, tarball);

      return tarball;
    },
  );

  json("package.json", {
    name: "perk-package-consumer",
    private: true,
    type: "module",
    dependencies: Object.fromEntries(
      [
        "react",
        "react-dom",
        "@types/react",
        "@types/react-dom",
        "solid-js",
        "svelte",
        "typescript",
        "vue",
      ]
        .map((name) => [name, rootPackage.devDependencies[name]])
        .concat([["vitest", NEWEST_VITEST]])
        .concat(
          ["drizzle-orm", "effect", "hono", "kysely"].map((name) => [
            name,
            findPackage("@priemskiyyy/perk-server").manifest.devDependencies[
              name
            ],
          ]),
        ),
    ),
  });
  process.stdout.write(
    "Installing packed packages in an isolated consumer...\n",
  );
  run("npm", [
    "install",
    "--ignore-scripts",
    "--no-audit",
    "--no-fund",
    ...tarballs,
    ...SIBLINGS,
  ]);

  for (const { file, declarations, client, sdks } of bundles) {
    const bundle = read(file);
    const types = read(declarations);

    assert(!bundle.includes('from "src/'), `${file} kept a src alias import.`);
    assert.equal(
      bundle.startsWith('"use client";'),
      client,
      `${file} has the wrong "use client" state.`,
    );
    assert(!/^export default /m.test(bundle), `${file} has a default export.`);
    assert(types.includes("@example"), `${declarations} lost its examples.`);

    for (const sdk of sdks) {
      assert(!importsFrom(bundle, sdk), `${file} imports ${sdk}.`);
      assert(!importsFrom(types, sdk), `${declarations} imports ${sdk}.`);
    }
  }

  for (const { manifest } of packages) {
    const dist = path.posix.join(manifest.name, "dist");

    for (const name of readdirSync(path.join(consumer, "node_modules", dist))) {
      const file = path.posix.join(dist, name);

      assert(
        !name.endsWith(".js") ||
          importsFrom(read(file), "node:") === NODE_FILES.includes(file),
        `${file} has to run ${NODE_FILES.includes(file) ? "in" : "without"} Node.`,
      );
    }
  }

  for (const { manifest } of packages) {
    assert(
      manifest.name === "@priemskiyyy/perk" ||
        !existsSync(
          path.join(
            consumer,
            "node_modules",
            manifest.name,
            "node_modules/@priemskiyyy/perk",
          ),
        ),
      `${manifest.name} installed its own copy of the core.`,
    );
  }

  assert(
    !/\b(Connection|ValueStore|AcceptedSnapshot|RuntimeState)\b/.test(
      read("@priemskiyyy/perk/dist/index.d.ts"),
    ),
    "Core declarations expose an internal name.",
  );

  const compilerOptions = {
    target: "ES2022",
    lib: ["ES2022", "DOM"],
    module: "ESNext",
    moduleResolution: "Bundler",
    jsx: "react-jsx",
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
    skipLibCheck: false,
    noEmit: true,
  };

  json("tsconfig.json", {
    compilerOptions: { ...compilerOptions, paths: { "app/*": ["./app/*"] } },
    include: ["*.ts", "*.tsx"],
  });
  cpSync(path.join(workspace, "scripts/consumer"), consumer, {
    recursive: true,
  });
  json(`${DRIZZLE}/tsconfig.json`, {
    compilerOptions: { ...compilerOptions, skipLibCheck: true },
    include: ["*.ts"],
  });

  process.stdout.write("Typechecking the public contracts...\n");
  run("npx", ["tsc", "--noEmit", "-p", "."]);
  run("npx", ["tsc", "--noEmit", "-p", DRIZZLE]);
  process.stdout.write("Running the packed packages under Node...\n");
  process.stdout.write(run("node", ["smoke.mjs"]));
  process.stdout.write(`Running the test kits in Vitest ${NEWEST_VITEST}...\n`);
  run("npx", ["vitest", "run"]);
  process.stdout.write("Running the packed perk command...\n");

  const perk = (...args) => {
    const { status, stdout, stderr } = spawnSync(
      "npx",
      ["--no-install", "perk", ...args],
      { cwd: consumer, encoding: "utf8", timeout: 60_000 },
    );

    return { status, stdout, stderr };
  };

  const askWhy = () => JSON.parse(perk("why", "ada", "--json").stdout).features;

  assert.deepEqual(askWhy().premium, {
    access: "denied",
    because: "plan",
    plans: ["pro"],
    was: null,
  });

  const bought = perk("play", "ada", "buy", "pro");

  assert.equal(bought.status, 2);
  assert.match(bought.stderr, /^perk: Nobody answers at .* It is saved/);
  assert.equal(askWhy().premium.access, "granted");
  assert.deepEqual(perk("play", "ada", "buy", "gold"), {
    status: 2,
    stdout: "",
    stderr: 'perk: There is no plan "gold". There are: pro.\n',
  });
  process.stdout.write(
    `Verified ${tarballs.length} packages. Release artifacts are in .artifacts/release.\n`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
