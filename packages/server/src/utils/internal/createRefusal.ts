import type { RefusedAnswer } from "src/types/internal/RefusedAnswer";
import type { Refusal } from "src/types/Refusal";

export const createRefusal = (
  feature: string,
  answer: RefusedAnswer,
): Refusal => {
  if (answer.access === "unknown") {
    return { status: "unknown", feature };
  }

  if (answer.because === "plan") {
    return { status: "plan", feature, plans: answer.plans };
  }

  const { because, limit, used, plans } = answer;

  return { status: because, feature, limit, used, plans };
};
