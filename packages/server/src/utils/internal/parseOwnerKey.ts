import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";

export const parseOwnerKey = (
  key: string,
  [first, ...others]: OwnerTypes,
): Owner => {
  const type = others.find((one) => key.startsWith(`${one}:`));

  if (type === undefined) {
    return { type: first, id: key };
  }

  return { type, id: key.slice(type.length + 1) };
};
