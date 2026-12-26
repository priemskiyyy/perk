import type { MockPurchase } from "src/types/MockPurchase";
import { toMilliseconds } from "src/utils/common/toMilliseconds";

export const renewPurchase = (
  purchase: MockPurchase,
  now: number,
): MockPurchase => {
  const {
    state = "paid",
    end = null,
    every = null,
    by = "purchase",
    isLeaving = false,
  } = purchase;

  if (state !== "paid" || end === null || end.getTime() > now) {
    return purchase;
  }

  if (isLeaving) {
    return { ...purchase, state: "ended" };
  }

  if (every === null) {
    return purchase;
  }

  const last = end.getTime();
  const period = toMilliseconds(every);
  const periods = Math.floor((now - last) / period) + 1;

  return {
    ...purchase,
    end: new Date(last + periods * period),
    by: by === "trial" ? "purchase" : by,
  };
};
