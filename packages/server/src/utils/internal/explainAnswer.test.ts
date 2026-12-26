import { expect, test } from "vitest";

import type { OpenPlan } from "src/types/OpenPlan";
import type { PastPlan } from "src/types/PastPlan";
import { explainAnswer } from "src/utils/internal/explainAnswer";

const now = Date.parse("2026-06-01T12:00:00Z");

const open: OpenPlan = {
  plan: "premium",
  source: "web",
  by: "purchase",
  ends: { at: new Date("2026-07-01"), then: "renews" },
  trouble: null,
  isTest: false,
};

const past: PastPlan = {
  plan: "premium",
  source: "web",
  because: "ended",
  at: new Date("2026-05-01"),
  returns: null,
};

const START = "premium is open: they pay (web), ";
const OVER = "premium is over (web): ";

test.each<[Partial<OpenPlan>, string]>([
  [{}, `${START}renews on 2026-07-01`],
  [{ ends: null }, `${START}without an end that we know`],
  [
    { ends: { at: new Date(now), then: "renews" } },
    `${START}should have renewed on 2026-06-01, and we still wait`,
  ],
  [
    { trouble: "payment", isTest: true },
    `${START}renews on 2026-07-01, but the last payment failed, with test money`,
  ],
])("open with %o", (more, line) => {
  expect(
    explainAnswer(
      { plans: [{ ...open, ...more }], was: [], missing: [] },
      { owner: "ada", now },
    ),
  ).toEqual([line]);
});

test.each<[Partial<PastPlan>, string]>([
  [{}, `${OVER}it ended on 2026-05-01`],
  [{ at: null }, `${OVER}it ended on an unknown day`],
  [{ because: "payment" }, `${OVER}their card was declined, since 2026-05-01`],
  [{ because: "refunded" }, `${OVER}they got their money back on 2026-05-01`],
  [{ because: "paused" }, `${OVER}they paused it`],
  [
    { because: "paused", returns: new Date("2026-08-01") },
    `${OVER}they paused it, and it comes back on 2026-08-01`,
  ],
])("over with %o", (more, line) => {
  expect(
    explainAnswer(
      { plans: [], was: [{ ...past, ...more }], missing: [] },
      { owner: "ada", now },
    ),
  ).toEqual([line]);
});
