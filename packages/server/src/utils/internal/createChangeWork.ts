import type { Tools } from "@priemskiyyy/relay";

import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { parseChange } from "src/utils/internal/parseChange";

const readChanged = (handlers: unknown): unknown => {
  if (typeof handlers !== "object" || handlers === null) {
    return undefined;
  }

  return Reflect.get(handlers, "changed");
};

export const createChangeWork = <TTransaction>(handlers: unknown) => {
  const changed = readChanged(handlers);

  if (typeof changed !== "function") {
    throw createConfigurationError(
      "The worker needs a handler for `changed` of perk-server.",
    );
  }

  return async (input: unknown, tools: Tools<TTransaction>): Promise<void> => {
    await Reflect.apply(changed, handlers, [parseChange(input), tools]);
  };
};
