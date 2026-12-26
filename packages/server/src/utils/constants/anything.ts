import type { StandardSchema } from "@priemskiyyy/relay";

export const ANYTHING: StandardSchema<unknown> = {
  "~standard": {
    version: 1,
    vendor: "perk",
    validate: (value) => ({ value }),
  },
};
