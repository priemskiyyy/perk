import { expect, test, vi } from "vitest";

import * as api from "src/index";
import * as mock from "src/mock";
import * as testing from "src/testing";

test("the package exposes the runtime, its error and the three helpers, and no internals", () => {
  expect(Object.keys(api).sort()).toEqual([
    "Perk",
    "PerkError",
    "createEntitlementAdapter",
    "entitlement",
    "limit",
  ]);
});

test("the mock subpath exposes the mock adapter and the Perk of a test", () => {
  expect(Object.keys(mock)).toEqual(["createMockAdapter", "createTestPerk"]);
});

test("the testing subpath exposes the conformance suite", () => {
  expect(Object.keys(testing)).toEqual(["testEntitlementAdapter"]);
});

test("importing and constructing is inert: no timer, no session, no read", async () => {
  vi.useFakeTimers();

  const provider = mock.createMockAdapter();
  const fresh = await import("src/index");

  const perk = new fresh.Perk({
    adapter: provider.adapter,
    schema: { premium: fresh.entitlement() },
  });

  perk.entitlement("premium").subscribe(() => {});
  perk.status.subscribe(() => {});

  expect(vi.getTimerCount()).toBe(0);
  expect(provider.sessions).toEqual([]);
  expect(provider.reads).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
  vi.useRealTimers();
});
