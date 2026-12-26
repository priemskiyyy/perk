import type { Held } from "src/types/Held";
import { isMaybeDate } from "src/utils/common/isMaybeDate";
import { isRecord } from "src/utils/common/isRecord";
import { isOpenFacts } from "src/utils/internal/isOpenFacts";
import { isPastFacts } from "src/utils/internal/isPastFacts";

export const isHeld = (held: unknown): held is Held => {
  if (!isRecord(held)) {
    return false;
  }

  if (held["status"] === "over") {
    return isPastFacts(held);
  }

  return (
    held["status"] === "active" &&
    isMaybeDate(held["since"]) &&
    isOpenFacts(held)
  );
};
