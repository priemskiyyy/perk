import { expect, test } from "vitest";

import * as api from "src/index";

test("the package exposes the context functions and the five stores, and nothing else", () => {
  expect(Object.keys(api).sort()).toEqual([
    "entitlementStatusStore",
    "entitlementStore",
    "getPerk",
    "limitStore",
    "nativeEntitlementStore",
    "perkStatusStore",
    "setPerk",
  ]);
});
