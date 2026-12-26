import { expect, test } from "vitest";

import * as api from "src/index";

test("the package exposes the provider and the six primitives, and nothing else", () => {
  expect(Object.keys(api).sort()).toEqual([
    "PerkProvider",
    "useEntitlement",
    "useEntitlementStatus",
    "useLimit",
    "useNativeEntitlement",
    "usePerk",
    "usePerkStatus",
  ]);
});
