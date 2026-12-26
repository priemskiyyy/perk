import type { Answer } from "src/types/Answer";
import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";
import { HOUR, MINUTE, SECOND } from "src/utils/constants/time";

const AFTER_RENEWAL = 5 * MINUTE;
const BEFORE_CLOSING = 5 * MINUTE;
const LATE_PAYMENT = 2 * HOUR;

const listOpenTimes = (
  { ends }: OpenPlan,
  { now, lateRenewal }: { now: number; lateRenewal: number },
): number[] => {
  if (ends === null) {
    return [];
  }

  const end = ends.at.getTime();

  if (end <= now) {
    return [Math.min(now + HOUR, end + lateRenewal + SECOND)];
  }

  if (ends.then === "renews") {
    return [end + AFTER_RENEWAL];
  }

  if (end - now > BEFORE_CLOSING + MINUTE) {
    return [end - BEFORE_CLOSING];
  }

  return [end + SECOND];
};

const listPastTimes = ({ at }: PastPlan, now: number): number[] => {
  if (at === null || now - at.getTime() >= LATE_PAYMENT) {
    return [];
  }

  return [now + HOUR];
};

export const getNextLook = (
  { plans, was }: Pick<Answer, "plans" | "was">,
  { now, lateRenewal }: { now: number; lateRenewal: number },
): number | null => {
  const times = [
    ...plans.flatMap((plan) => listOpenTimes(plan, { now, lateRenewal })),
    ...was.flatMap((plan) => listPastTimes(plan, now)),
  ];

  if (times.length === 0) {
    return null;
  }

  return Math.min(...times);
};
