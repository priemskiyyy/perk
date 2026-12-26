import { expect, test } from "vitest";

import { parseChange } from "src/utils/internal/parseChange";

const at = new Date("2026-01-01");
const owner = { type: "user", id: "ada" };

const from = {
  source: "web",
  plan: "pro",
  by: "purchase",
  ends: { at, then: "renews" },
  trouble: null,
  isTest: false,
};

const was = { source: "web", plan: "pro", because: "ended", at, returns: null };

const toJson = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

test.each([
  ...["opened", "found", "trouble", "recovered"].map((kind) => ({
    owner,
    plan: "pro",
    kind,
    from,
  })),
  { owner, plan: "pro", kind: "closed", was },
  { owner, plan: "pro", kind: "closed", was: null },
])("$kind comes out of the queue as it went in", (change) => {
  expect(parseChange(toJson(change))).toEqual(change);
});

test.each([
  ["nothing", null],
  ["nobody", { plan: "pro", kind: "opened", from }],
  [
    "half an owner",
    { owner: { id: "ada" }, plan: "pro", kind: "opened", from },
  ],
  [
    "a number for an owner",
    { owner: { type: "user", id: 5 }, plan: "pro", kind: "opened", from },
  ],
  ["no plan", { owner, kind: "opened", from }],
  ["another kind", { owner, plan: "pro", kind: "constructor", from }],
  ["nothing to open it", { owner, plan: "pro", kind: "opened" }],
  [
    "an end without a date",
    { owner, plan: "pro", kind: "opened", from: { ...from, ends: { at: 5 } } },
  ],
  [
    "a plan from nowhere",
    {
      owner,
      plan: "pro",
      kind: "opened",
      from: { ...from, ends: null, source: undefined },
    },
  ],
  ["no word about before", { owner, plan: "pro", kind: "closed" }],
  [
    "an end from nowhere",
    {
      owner,
      plan: "pro",
      kind: "closed",
      was: { ...was, source: undefined },
    },
  ],
  [
    "a reason of another version",
    { owner, plan: "pro", kind: "closed", was: { ...was, because: "bored" } },
  ],
])("%s never reaches your handler", (_, input) => {
  expect(() => parseChange(input)).toThrow(
    "This version of perk-server cannot read a change that was saved.",
  );
});
