import { expect, test } from "vitest";

import { entitlement } from "src/utils/entitlement";

test("a definition names the provider key only when one is given, and is frozen", () => {
  expect(entitlement()).toEqual({ kind: "entitlement" });
  expect(entitlement()).not.toHaveProperty("key");
  expect(entitlement({ key: "pro_exports" })).toEqual({
    kind: "entitlement",
    key: "pro_exports",
  });
  expect(Object.isFrozen(entitlement({ key: "pro_exports" }))).toBe(true);
});
