import { describe, expect, test } from "vitest";

import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";
import { DAY, HOUR, MINUTE, SECOND } from "src/utils/constants/time";
import { getNextLook } from "src/utils/internal/getNextLook";

const now = Date.parse("2026-06-01");

const look = ({
  open = [],
  past = [],
}: {
  open?: [wait: number, then: "renews" | "closes"][];
  past?: number[];
}) => {
  const next = getNextLook(
    {
      plans: open.map(([wait, then]): OpenPlan => ({
        source: "web",
        plan: "premium",
        by: "purchase",
        ends: { at: new Date(now + wait), then },
        trouble: null,
        isTest: false,
      })),
      was: past.map((ago): PastPlan => ({
        source: "web",
        plan: "premium",
        because: "ended",
        at: new Date(now - ago),
        returns: null,
      })),
    },
    { now, lateRenewal: DAY },
  );

  return next === null ? null : next - now;
};

describe("getNextLook", () => {
  test("five minutes after a renewal", () => {
    expect(look({ open: [[DAY, "renews"]] })).toBe(DAY + 5 * MINUTE);
  });

  test("five minutes before the door closes, and then right after", () => {
    expect(look({ open: [[DAY, "closes"]] })).toBe(DAY - 5 * MINUTE);
    expect(look({ open: [[5 * MINUTE, "closes"]] })).toBe(5 * MINUTE + SECOND);
  });

  test("once an hour while a renewal is late, and when the patience is over", () => {
    expect(look({ open: [[-HOUR, "renews"]] })).toBe(HOUR);
    expect(look({ open: [[MINUTE - DAY, "renews"]] })).toBe(MINUTE + SECOND);
  });

  test("once more after an end, because a late payment is told late", () => {
    expect(look({ past: [HOUR] })).toBe(HOUR);
    expect(look({ past: [2 * HOUR] })).toBeNull();
  });

  test("the first of all, and never when nothing can change", () => {
    expect(
      look({
        open: [
          [DAY, "renews"],
          [2 * HOUR, "closes"],
        ],
        past: [MINUTE],
      }),
    ).toBe(HOUR);
    expect(look({})).toBeNull();
  });
});
