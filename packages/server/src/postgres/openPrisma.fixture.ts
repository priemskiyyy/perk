import { createRequire } from "node:module";
import { PrismaPg } from "@prisma/adapter-pg";
import { getPrismaClient } from "@prisma/client/runtime/client";

const COMPILER = "@prisma/client/runtime/query_compiler_fast_bg.postgresql";
const load = createRequire(import.meta.url);

const PrismaClient = getPrismaClient({
  previewFeatures: [],
  clientVersion: "7.10.1",
  engineVersion: "7.10.1",
  activeProvider: "postgresql",
  inlineSchema: 'datasource db {\n  provider = "postgresql"\n}\n',
  runtimeDataModel: { models: {}, enums: {}, types: {} },
  parameterizationSchema: { strings: [], graph: "AAAA" },
  compilerWasm: {
    getRuntime: async () => load(`${COMPILER}.js`),
    getQueryCompilerWasmModule: async () => {
      const { wasm }: { wasm: string } = load(`${COMPILER}.wasm-base64.js`);

      return new WebAssembly.Module(Buffer.from(wasm, "base64"));
    },
    importName: "./query_compiler_fast_bg.js",
  },
});

export const openPrisma = (connectionString: string) =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
