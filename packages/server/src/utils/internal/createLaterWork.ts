import type { PartTools, Tools } from "@priemskiyyy/relay";

import type { ServerContext } from "src/types/internal/ServerContext";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { createLook } from "src/utils/internal/createLook";
import { parseLater } from "src/utils/internal/parseLater";

export const createLaterWork =
  <TTransaction, TJobTransaction>(
    context: ServerContext<TTransaction>,
    part: PartTools<TJobTransaction>,
  ) =>
  async (input: unknown, tools: Tools<TJobTransaction>): Promise<void> => {
    const { source, owner, kind } = parseLater(input);

    if (!context.adapters.has(source)) {
      if (tools.job.isLast) {
        return;
      }

      throw createConfigurationError(`There is no adapter "${source}".`);
    }

    const look = createLook(context, { source, part, kind });

    await look({ id: owner }, tools);
  };
