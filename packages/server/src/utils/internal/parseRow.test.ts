import { expect, test } from "vitest";

import type { AccessRow } from "src/types/AccessRow";
import { parseRow } from "src/utils/internal/parseRow";

test("only dates become dates, whatever a shop or a plan is called", () => {
  const row: AccessRow = {
    sources: {
      at: {
        held: [
          {
            plan: "2026-01-01T00:00:00.000Z",
            status: "over",
            because: "ended",
            at: new Date("2026-01-01"),
            returns: null,
          },
        ],
        asked: 1,
        sold: "a",
      },
    },
    told: { since: "open", at: "closed" },
  };

  expect(parseRow(JSON.stringify(row))).toEqual(row);
});

const over = { plan: "pro", status: "over", because: "ended", at: null };

const active = {
  plan: "pro",
  status: "active",
  by: "purchase",
  ends: null,
  trouble: null,
  since: null,
  isTest: false,
};

const createRow = (held: object, told: unknown = null) => ({
  sources: { web: { held: [held], asked: 1, sold: "a" } },
  told,
});

test.each([
  ["no row at all", null],
  ["a list", []],
  ["no sources", { told: null }],
  ["a source without facts", { sources: { web: null }, told: null }],
  [
    "no list of plans",
    { sources: { web: { held: {}, asked: 1, sold: "a" } }, told: null },
  ],
  [
    "no time",
    { sources: { web: { held: [], asked: "1", sold: "a" } }, told: null },
  ],
  [
    "no word about what was sold",
    { sources: { web: { held: [], asked: 1 } }, told: null },
  ],
  ["a plan without a name", createRow({ ...active, plan: 5 })],
  ["a status of another version", createRow({ ...active, status: "lent" })],
  ["another way to have it", createRow({ ...active, by: "constructor" })],
  ["an end without a date", createRow({ ...active, ends: { at: "soon" } })],
  [
    "an end that does what nobody knows",
    createRow({
      ...active,
      ends: { at: "2026-01-01T00:00:00.000Z", then: "pauses" },
    }),
  ],
  ["another trouble", createRow({ ...active, trouble: "strike" })],
  ["a beginning without a date", createRow({ ...active, since: "once" })],
  ["no word about a test", createRow({ ...active, isTest: undefined })],
  ["another reason", createRow({ ...over, returns: null, because: "bored" })],
  ["a past without a date", createRow({ ...over, returns: null, at: 5 })],
  ["a return without a date", createRow({ ...over, returns: "soon" })],
  ["news that nobody knows", createRow(active, { pro: "ajar" })],
  [
    "news that somebody knows, and others that nobody does",
    createRow(active, { max: "open", pro: "ajar" }),
  ],
  ["news without a list", createRow(active, "open")],
])("a row with %s is an error, and not a no", (_, row) => {
  expect(() => parseRow(JSON.stringify(row))).toThrow(
    "This version of perk-server cannot read a saved row.",
  );
});

test("a row of a purchase that is over, and of one with an end, is read", () => {
  const ends = { at: new Date("2026-01-01"), then: "closes" };

  const rows = [
    createRow({ ...over, returns: new Date("2026-02-01") }),
    createRow({ ...active, ends, since: ends.at, trouble: "payment" }),
    createRow({ ...active, by: "gift" }, { pro: "trouble" }),
  ];

  for (const row of rows) {
    expect(parseRow(JSON.stringify(row))).toEqual(row);
  }
});
