import type { Held } from "src/types/Held";
import type { MockPurchase } from "src/types/MockPurchase";
import type { MockState } from "src/types/MockState";
import type { OverHeld } from "src/types/OverHeld";
import { DAY } from "src/utils/constants/time";

const REASONS: Record<
  Exclude<MockState, "paid" | "late">,
  OverHeld["because"]
> = {
  locked: "payment",
  ended: "ended",
  refunded: "refunded",
  paused: "paused",
};

const PAUSE = 30 * DAY;

export const createMockHeld = <TPlan extends string>({
  plan,
  state = "paid",
  start = new Date(0),
  end = null,
  by = "purchase",
  isLeaving = false,
  isTest = false,
}: MockPurchase<TPlan>): Held<TPlan> => {
  if (state === "paid" || state === "late") {
    const isLate = state === "late";

    return {
      plan,
      status: "active",
      by,
      ends:
        end === null || isLate
          ? null
          : { at: end, then: isLeaving ? "closes" : "renews" },
      trouble: isLate ? "payment" : null,
      since: start,
      isTest,
    };
  }

  return {
    plan,
    status: "over",
    because: REASONS[state],
    at: end,
    returns:
      state === "paused" && end !== null
        ? new Date(end.getTime() + PAUSE)
        : null,
  };
};
