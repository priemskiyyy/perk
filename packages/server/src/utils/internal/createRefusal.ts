import type { RefusedAnswer } from "src/types/internal/RefusedAnswer";
import type { Refusal } from "src/types/Refusal";

export const createRefusal = (
  feature: string,
  answer: RefusedAnswer,
): Refusal => {
  if (answer.access === "unknown") {
    return { code: "ACCESS_UNKNOWN", feature };
  }

  if (answer.because === "plan") {
    return { code: "NOT_INCLUDED", feature, plans: answer.plans };
  }

  const { limit, used, plans } = answer;

  return { code: "LIMIT_REACHED", feature, limit, used, plans };
};
