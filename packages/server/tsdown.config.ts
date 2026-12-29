import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/postgres.ts",
    "src/pg.ts",
    "src/pglite.ts",
    "src/drizzle.ts",
    "src/kysely.ts",
    "src/prisma.ts",
    "src/hono.ts",
    "src/web.ts",
    "src/effect.ts",
    "src/mock.ts",
    "src/play.ts",
    "src/testing.ts",
  ],
  format: ["esm"],
  target: "es2022",
  platform: "neutral",
  dts: true,
  clean: true,
  deps: { onlyBundle: ["@priemskiyyy/noon"] },
  sourcemap: true,
});
