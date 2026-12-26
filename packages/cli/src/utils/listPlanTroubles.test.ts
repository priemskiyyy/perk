import { entitlement, limit } from "@priemskiyyy/perk";
import { memory, PerkServer } from "@priemskiyyy/perk-server";
import { createMockAdapter } from "@priemskiyyy/perk-server/mock";
import { expect, test } from "vitest";

import { listPlanTroubles } from "src/utils/listPlanTroubles";
import { createPerk } from "src/utils/openApp.fixture";

test("plans that are fine", () => {
  expect(listPlanTroubles(createPerk().options)).toEqual([]);
});

test("a feature that nothing opens, a plan that nobody sells, and two that are one", () => {
  const { options } = new PerkServer({
    schema: { quotes: entitlement(), seats: limit(), dead: entitlement() },
    plans: {
      free: { quotes: false, seats: 0, dead: false },
      premium: { quotes: true },
      team: { seats: 3 },
      secret: { includes: ["team"] },
    },
    store: memory(),
    adapters: {
      web: createMockAdapter({
        plans: { premium: "month", team: "month", secret: null },
      }).adapter,
    },
  });

  expect(listPlanTroubles(options)).toEqual([
    "dead: no plan opens it.",
    "secret: no shop sells it, so only a gift opens it.",
    expect.stringContaining(
      'premium and team: web sells both of them as "month"',
    ),
  ]);
});

test("a number that is zero opens nothing, and two plans that a shop does not sell are not one", () => {
  expect(
    listPlanTroubles({
      schema: { seats: {} },
      plans: { free: { seats: 0 }, premium: { seats: 0 }, studio: {} },
      adapters: { web: { plans: { premium: null, studio: null } } },
    }),
  ).toEqual([
    "seats: no plan opens it.",
    "premium: no shop sells it, so only a gift opens it.",
    "studio: no shop sells it, so only a gift opens it.",
  ]);
});
