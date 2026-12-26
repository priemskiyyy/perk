import { AccessUnknown } from "src/effect/AccessUnknown";
import { LimitReached } from "src/effect/LimitReached";
import { NotIncluded } from "src/effect/NotIncluded";
import type { RefusedAnswer } from "src/types/internal/RefusedAnswer";

export const createNeedError = (feature: string, answer: RefusedAnswer) => {
  if (answer.access === "unknown") {
    return new AccessUnknown({ feature });
  }

  if (answer.because === "plan") {
    return new NotIncluded({ feature, plans: answer.plans });
  }

  const { limit, used, plans } = answer;

  return new LimitReached({ feature, limit, used, plans });
};
