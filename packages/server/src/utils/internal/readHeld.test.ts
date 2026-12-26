import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { readHeld } from "src/utils/internal/readHeld";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const { adapter } = createMockAdapter({ plans: { premium: 1 } });

test("a shop that never answers is a shop that is down", async () => {
  const read = readHeld(
    { ...adapter, read: () => new Promise(() => {}) },
    { owner: "ada", now: 0 },
  );

  const refused = expect(read).rejects.toThrow(
    "mock did not answer within 10000 milliseconds.",
  );

  await vi.advanceTimersByTimeAsync(10_000);
  await refused;
});

test("nothing waits after an answer", async () => {
  expect(await readHeld(adapter, { owner: "ada", now: 0 })).toEqual([]);
  expect(vi.getTimerCount()).toBe(0);
});

const active = {
  plan: "premium",
  status: "active",
  by: "purchase",
  ends: null,
  trouble: null,
  since: null,
  isTest: false,
};

const never = new Date(Number.NaN);

test.each([
  ["nothing", undefined],
  ["no list", { held: [] }],
  ["a list of nothing", [null]],
  ["a list of names", ["premium"]],
  ["a status that nobody knows", [{ ...active, status: "lent" }]],
  [
    "an end that is no date",
    [{ ...active, ends: { at: never, then: "closes" } }],
  ],
  ["a beginning that is no date", [{ ...active, since: never }]],
  [
    "no word about when it comes back",
    [{ plan: "premium", status: "over", because: "ended", at: null }],
  ],
])("a shop that answers with %s has not answered", async (_, answer) => {
  const shop = { ...adapter };

  Object.assign(shop, { read: async () => answer });

  await expect(readHeld(shop, { owner: "ada", now: 0 })).rejects.toThrow(
    "mock answered in a way that perk-server cannot read.",
  );
});
