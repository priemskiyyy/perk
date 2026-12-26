import { expect, test } from "vitest";

import { limit } from "src/utils/limit";

test("a definition names the provider key only when one is given, and is frozen", () => {
  expect(limit()).toEqual({ kind: "limit" });
  expect(limit()).not.toHaveProperty("key");
  expect(limit({ key: "max_widgets" })).toEqual({
    kind: "limit",
    key: "max_widgets",
  });
  expect(Object.isFrozen(limit({ key: "max_widgets" }))).toBe(true);
});
