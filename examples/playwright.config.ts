import { defineConfig, devices } from "@playwright/test";

const preview = (name: string, port: number) => ({
  command: `pnpm --filter example-${name} exec vite build && pnpm --filter example-${name} exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
  cwd: "..",
  url: `http://127.0.0.1:${port}`,
  reuseExistingServer: process.env.CI === undefined,
  timeout: 120_000,
});

export default defineConfig({
  testDir: ".",
  testMatch: [
    "lumen.spec.ts",
    "frameworks.spec.ts",
    "expo.spec.ts",
    "server.spec.ts",
  ],
  outputDir: "../.artifacts/example-results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: process.env.CI !== undefined,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:4390",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium" }],
  webServer: [
    preview("react", 4390),
    preview("vue", 4391),
    preview("solid", 4392),
    preview("svelte", 4393),
    {
      command:
        "pnpm --filter example-expo build && pnpm --filter example-expo exec vite preview --outDir dist --host 127.0.0.1 --port 4394 --strictPort",
      cwd: "..",
      url: "http://127.0.0.1:4394",
      reuseExistingServer: process.env.CI === undefined,
      timeout: 180_000,
    },
    {
      command:
        "rm -f examples/server/.perk/test.json && pnpm --filter example-server preview",
      cwd: "..",
      url: "http://127.0.0.1:4395",
      env: { PORT: "4395", PLAYGROUND_FILE: ".perk/test.json" },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
