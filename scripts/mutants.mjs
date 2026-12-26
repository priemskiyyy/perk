import { ADAPTERS_MUTANTS } from "./mutants/adapters.mjs";
import { CLI_MUTANTS } from "./mutants/cli.mjs";
import { CORE_MUTANTS } from "./mutants/core.mjs";
import { REACT_MUTANTS } from "./mutants/react.mjs";
import { SERVER_MUTANTS } from "./mutants/server.mjs";
import { SHOPS_MUTANTS } from "./mutants/shops.mjs";

export const MUTANTS = [
  ...ADAPTERS_MUTANTS,
  ...CLI_MUTANTS,
  ...CORE_MUTANTS,
  ...REACT_MUTANTS,
  ...SERVER_MUTANTS,
  ...SHOPS_MUTANTS,
];
