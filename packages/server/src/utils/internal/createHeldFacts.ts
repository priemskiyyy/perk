import type { HeldFacts, OverFacts } from "src/types/internal/HeldFacts";
import type { SubscriptionState } from "src/types/internal/SubscriptionState";
import { createOverFacts } from "src/utils/internal/createOverFacts";

const REASONS: Readonly<
  Record<
    Exclude<SubscriptionState, "trial" | "paid" | "late">,
    OverFacts["because"]
  >
> = {
  locked: "payment",
  ended: "ended",
  paused: "paused",
  refunded: "refunded",
};

export const createHeldFacts = ({
  state,
  since,
  end,
  isLeaving = false,
  isTest,
  now,
  returns = null,
}: {
  state: SubscriptionState;
  since: Date | null;
  end: Date | null;
  isLeaving?: boolean;
  isTest: boolean;
  now: Date;
  returns?: Date | null;
}): HeldFacts => {
  if (state !== "trial" && state !== "paid" && state !== "late") {
    return createOverFacts({
      because: REASONS[state],
      at: end,
      now,
      returns,
    });
  }

  const isLate = state === "late";

  return {
    status: "active",
    by: state === "trial" ? "trial" : "purchase",
    ends:
      isLate || end === null
        ? null
        : { at: end, then: isLeaving ? "closes" : "renews" },
    trouble: isLate ? "payment" : null,
    since,
    isTest,
  };
};
