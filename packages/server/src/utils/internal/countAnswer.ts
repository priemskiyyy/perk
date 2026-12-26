import type { CountedAnswer } from "src/types/CountedAnswer";
import type { LimitAnswer } from "src/types/LimitAnswer";

export const countAnswer = (
  answer: LimitAnswer,
  used: number,
): CountedAnswer => {
  if (answer.access !== "granted") {
    return answer;
  }

  const { limit, plans } = answer;

  if (limit === "unlimited") {
    return { ...answer, used, left: limit };
  }

  if (used < limit) {
    return { ...answer, used, left: limit - used };
  }

  return { access: "denied", because: "limit", limit, used, plans };
};
