import { LONGEST_OWNER } from "src/utils/constants/owner";

export const isOwnerKey = (key: string): boolean =>
  key.length > 0 &&
  key.length <= LONGEST_OWNER &&
  !key.includes("\0") &&
  !/\p{Surrogate}/u.test(key);
