import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/perk.ts"],
  format: ["esm"],
  target: "es2023",
  platform: "node",
  fixedExtension: false,
  dts: false,
  clean: true,
  deps: { onlyBundle: ["@priemskiyyy/noon"] },
  sourcemap: false,
});
