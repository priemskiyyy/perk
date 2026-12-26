import type { PerkErrorCode } from "src/types/PerkErrorCode";
import { PerkError } from "src/utils/PerkError";

export const toPerkError = (
  cause: unknown,
  code: PerkErrorCode,
  message: string,
): PerkError => {
  if (cause instanceof PerkError) {
    return cause;
  }

  return new PerkError({ code, message, cause });
};
