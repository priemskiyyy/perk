import type { Owner, OwnerTypes } from "@priemskiyyy/perk-server";

import type { App } from "src/types/App";
import { CommandError } from "src/utils/CommandError";

const DEFAULT: OwnerTypes = ["user"];

export const parseOwner = (
  word: string,
  { perk }: Pick<App, "perk">,
): Owner => {
  const { owners = DEFAULT } = perk.options;
  const type = owners.find((one) => word.startsWith(`${one}:`));

  if (type === undefined) {
    return { type: owners[0], id: word };
  }

  const id = word.slice(type.length + 1);

  if (type === owners[0] && !id.startsWith(`${type}:`)) {
    throw new CommandError(
      `Is that the ${type} "${id}", or the one whose id is "${word}"? Write ${id}, or ${type}:${word}.`,
    );
  }

  return { type, id };
};
