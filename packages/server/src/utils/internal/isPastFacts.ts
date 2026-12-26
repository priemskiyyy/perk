import type { PastPlan } from "src/types/PastPlan";
import { isKeyOf } from "src/utils/common/isKeyOf";
import { isMaybeDate } from "src/utils/common/isMaybeDate";

const REASONS: Readonly<Record<PastPlan["because"], true>> = {
  ended: true,
  payment: true,
  refunded: true,
  paused: true,
};

export const isPastFacts = (
  value: Readonly<Record<string, unknown>>,
): value is Omit<PastPlan, "source"> => {
  const { plan, because, at, returns } = value;

  return (
    typeof plan === "string" &&
    isKeyOf(REASONS, because) &&
    isMaybeDate(at) &&
    isMaybeDate(returns)
  );
};
