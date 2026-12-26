import { expect, test } from "vitest";

import { perk, schema } from "src/shop.fixture";
import type { AccessRow } from "src/types/AccessRow";
import type { Held } from "src/types/Held";
import { DAY } from "src/utils/constants/time";
import { createAnswer } from "src/utils/internal/createAnswer";
import { createCatalog } from "src/utils/internal/createCatalog";
import { createChanges } from "src/utils/internal/createChanges";

const now = Date.parse("2026-06-01");
const catalog = createCatalog(schema, perk.options.plans);

const createActive = (since: number): Held => ({
  plan: "premium",
  status: "active",
  by: "purchase",
  ends: { at: new Date(now + DAY), then: "renews" },
  trouble: null,
  since: new Date(since),
  isTest: false,
});

const over: Held = {
  plan: "premium",
  status: "over",
  because: "ended",
  at: new Date(now - 90 * DAY),
  returns: null,
};

const listKinds = (held: Held[], told: AccessRow["told"] = null) => {
  const row: AccessRow = {
    sources: { web: { held, asked: now, sold: "w1" } },
    told,
  };

  const answer = createAnswer([row], {
    now,
    rules: {
      catalog,
      marks: new Map([["web", "w1"]]),
      sold: new Map([["web", ["premium", "studio"]]]),
      lateRenewal: DAY,
      testPurchases: "open",
    },
  });

  const { changes } = createChanges(row, {
    owner: { type: "user", id: "ada" },
    answer,
    now,
    catalog,
  });

  return changes.map(({ kind }) => kind);
};

test("what is a day old at most is new, and what is older was only found", () => {
  expect(listKinds([createActive(now - DAY)])).toEqual(["opened"]);
  expect(listKinds([createActive(now - DAY - 1)])).toEqual(["found"]);
});

test("a purchase that ended before says nothing about how old the new one is", () => {
  expect(listKinds([over, createActive(now - 2 * DAY)])).toEqual(["found"]);
});

test("whoever was told that it is over comes back, also when we hear of it late", () => {
  expect(
    listKinds([createActive(now - 2 * DAY)], { premium: "closed" }),
  ).toEqual(["opened"]);
});
