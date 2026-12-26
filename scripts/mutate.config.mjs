import { mergeConfig } from "vitest/config";

import base from "../vitest.config.ts";

const { PERK_MUTANT: planted } = process.env;

const mutant = planted === undefined ? null : JSON.parse(planted);

export default mergeConfig(base, {
  plugins: [
    {
      name: "perk-mutant",
      enforce: "pre",
      transform(code, id) {
        const [file] = id.split("?");

        if (mutant === null || file !== mutant.file) {
          return null;
        }

        return {
          code: code.replace(mutant.find, () => mutant.replace),
          map: null,
        };
      },
    },
  ],
});
