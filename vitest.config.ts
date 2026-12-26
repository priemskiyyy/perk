import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";
import type { TestProjectConfiguration } from "vitest/config";
import solid from "vite-plugin-solid";

type ProjectOptions = {
  environment: "node" | "jsdom";
  dedupe: string[];
  name: string;
  include: string;
  globalSetup: string;
};

const project = (
  directory: string,
  name: string,
  options: Partial<ProjectOptions> = {},
) =>
  ({
    extends: true,
    resolve: {
      alias: {
        src: fileURLToPath(
          new URL(`./${directory}/${name}/src`, import.meta.url),
        ),
      },
      dedupe: options.dedupe ?? [],
    },
    test: {
      name: options.name ?? name,
      include: [
        `${directory}/${name}/src/**/${options.include ?? "*.test.{ts,tsx}"}`,
      ],
      exclude:
        options.include === undefined ? ["**/*.integration.test.ts"] : [],
      globalSetup: options.globalSetup ?? [],
      environment: options.environment ?? "node",
    },
  }) satisfies TestProjectConfiguration;

const source = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const exampleAliases = (name: string) => ({
  src: source(`./examples/${name}/src`),
  "examples/shared": source("./examples/shared"),
});

const examplePage = {
  environment: "jsdom",
  setupFiles: [source("./scripts/vitest-patience.mjs")],
  testTimeout: 60_000,
};

const exampleProjects: TestProjectConfiguration[] = [
  {
    extends: true,
    resolve: { alias: exampleAliases("server") },
    test: {
      name: "example-server",
      include: ["examples/server/src/**/*.test.ts"],
      exclude: ["**/*.integration.test.ts"],
    },
  },
  {
    extends: true,
    resolve: { alias: exampleAliases("server") },
    test: {
      name: "example-server-postgres",
      include: ["examples/server/src/**/*.integration.test.ts"],
      globalSetup: source("./scripts/vitest-postgres.mjs"),
    },
  },
  {
    extends: true,
    resolve: {
      alias: exampleAliases("react"),
      dedupe: ["react", "react-dom"],
    },
    test: {
      ...examplePage,
      name: "example-react",
      include: ["examples/react/src/**/*.test.{ts,tsx}"],
      server: { deps: { inline: ["@phosphor-icons/react"] } },
    },
  },
  {
    extends: true,
    plugins: [vue()],
    resolve: { alias: exampleAliases("vue"), dedupe: ["vue"] },
    test: {
      ...examplePage,
      name: "example-vue",
      include: ["examples/vue/src/**/*.test.ts"],
    },
  },
  {
    extends: true,
    plugins: [solid()],
    resolve: {
      alias: exampleAliases("solid"),
      conditions: ["development", "browser"],
      dedupe: ["solid-js"],
    },
    test: {
      ...examplePage,
      name: "example-solid",
      include: ["examples/solid/src/**/*.test.{ts,tsx}"],
      server: { deps: { inline: [/solid-js/] } },
    },
  },
  {
    extends: true,
    plugins: [svelte({ configFile: false })],
    resolve: { alias: exampleAliases("svelte"), conditions: ["browser"] },
    test: {
      ...examplePage,
      name: "example-svelte",
      include: ["examples/svelte/src/**/*.test.ts"],
    },
  },
];

const adapterProjects = readdirSync(
  new URL("./packages/adapters", import.meta.url),
)
  .filter((name) =>
    existsSync(
      new URL(`./packages/adapters/${name}/package.json`, import.meta.url),
    ),
  )
  .map((name) => project("packages/adapters", name));

export default defineConfig({
  test: {
    globals: false,
    restoreMocks: true,
    // Node 26 has a localStorage of its own, which is empty and hides the one of jsdom.
    execArgv: ["--no-experimental-webstorage"],
    projects: [
      project("packages", "core"),
      project("packages", "cli"),
      project("packages", "server"),
      project("packages", "server", {
        name: "server-postgres",
        include: "*.integration.test.ts",
        globalSetup: source("./scripts/vitest-postgres.mjs"),
      }),
      project("packages", "react", {
        environment: "jsdom",
        dedupe: ["react", "react-dom"],
      }),
      project("packages", "vue", { environment: "jsdom" }),
      {
        extends: true,
        resolve: {
          alias: { src: source("./packages/solid/src") },
          conditions: ["development", "browser"],
        },
        test: {
          name: "solid",
          include: ["packages/solid/src/**/*.test.{ts,tsx}"],
          exclude: ["**/*.server.test.{ts,tsx}"],
          environment: "jsdom",
          server: { deps: { inline: [/solid-js/] } },
        },
      },
      {
        extends: true,
        resolve: { alias: { src: source("./packages/solid/src") } },
        test: {
          name: "solid-ssr",
          include: ["packages/solid/src/**/*.server.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        plugins: [svelte({ configFile: false })],
        resolve: {
          alias: { src: source("./packages/svelte/src") },
          conditions: ["browser"],
        },
        test: {
          name: "svelte",
          include: ["packages/svelte/src/**/*.test.ts"],
          environment: "jsdom",
        },
      },
      {
        extends: true,
        resolve: {
          alias: { src: source("./packages/devtools/src") },
          conditions: ["development", "browser"],
          dedupe: ["react", "react-dom"],
        },
        test: {
          name: "devtools",
          include: ["packages/devtools/src/**/*.test.{ts,tsx}"],
          environment: "jsdom",
          server: { deps: { inline: [/solid-js/] } },
        },
      },
      ...exampleProjects,
      ...adapterProjects,
    ],
  },
});
