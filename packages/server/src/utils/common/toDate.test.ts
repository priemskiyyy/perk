import { expect, test } from "vitest";

import { toDate } from "src/utils/common/toDate";

test("seconds, a text and a date are a date", () => {
  const date = new Date("2026-06-01T12:00:00Z");

  expect(toDate(date.getTime() / 1_000)).toEqual(date);
  expect(toDate("2026-06-01T12:00:00Z")).toEqual(date);
  expect(toDate(date)).toEqual(date);
});

test.each([null, undefined, {}, true, "", "soon", Number.NaN, new Date("no")])(
  "%o is none",
  (value) => {
    expect(toDate(value)).toBeNull();
  },
);
