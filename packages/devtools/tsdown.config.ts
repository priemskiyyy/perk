import { defineConfig } from "tsdown";

export default defineConfig({
  entry: [
    "src/index.ts",
    "src/react.tsx",
    "src/vue.ts",
    "src/solid.ts",
    "src/svelte.ts",
  ],
  format: ["esm"],
  target: "es2022",
  platform: "neutral",
  dts: true,
  clean: true,
  sourcemap: true,
  outputOptions: {
    banner: (chunk) => (chunk.fileName === "react.js" ? '"use client";' : ""),
  },
});
