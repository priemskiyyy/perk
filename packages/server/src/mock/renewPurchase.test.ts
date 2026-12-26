import { describe, expect, test } from "vitest";

import { renewPurchase } from "src/mock/renewPurchase";
import type { MockPurchase } from "src/types/MockPurchase";
import { DAY } from "src/utils/constants/time";

const paid: MockPurchase = {
  plan: "premium",
  end: new Date(30 * DAY),
  every: "30d",
};

describe("renewPurchase", () => {
  test("nothing happens before the end", () => {
    expect(renewPurchase(paid, 30 * DAY - 1)).toBe(paid);
  });

  test("it renews as often as the time has gone by, and a trial becomes a purchase", () => {
    expect(renewPurchase({ ...paid, by: "trial" }, 30 * DAY)).toEqual({
      ...paid,
      by: "purchase",
      end: new Date(60 * DAY),
    });
    expect(renewPurchase(paid, 100 * DAY).end).toEqual(new Date(120 * DAY));
    expect(renewPurchase({ ...paid, by: "family" }, 30 * DAY).by).toBe(
      "family",
    );
  });

  test("whoever canceled is out", () => {
    expect(renewPurchase({ ...paid, isLeaving: true }, 30 * DAY)).toMatchObject(
      { state: "ended", end: new Date(30 * DAY) },
    );
  });

  test.each<MockPurchase>([
    { ...paid, state: "late" },
    { ...paid, state: "refunded" },
    { plan: "premium", end: null, every: null },
    { plan: "premium" },
  ])("this one never renews: %o", (purchase) => {
    expect(renewPurchase(purchase, 100 * DAY)).toBe(purchase);
  });
});
