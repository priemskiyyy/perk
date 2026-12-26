import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import { LONGEST_OWNER } from "src/utils/constants/owner";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { isOwnerKey } from "src/utils/internal/isOwnerKey";

export const createOwnerKey = (
  { type, id }: Owner,
  [first, ...others]: OwnerTypes,
): string => {
  if (type !== first && !others.includes(type)) {
    throw createConfigurationError(
      `"${type}" is no kind of owner here. There are: ${[first, ...others].join(", ")}.`,
    );
  }

  const key = type === first ? id : `${type}:${id}`;

  if (id.length === 0 || !isOwnerKey(key)) {
    throw createConfigurationError(
      `The id of a ${type} needs 1 to ${LONGEST_OWNER} characters that a database can keep.`,
    );
  }

  const taken = others.find(
    (one) => type === first && id.startsWith(`${one}:`),
  );

  if (taken !== undefined) {
    throw createConfigurationError(
      `The id of a ${type} cannot begin with "${taken}:", because that is a ${taken}.`,
    );
  }

  return key;
};
