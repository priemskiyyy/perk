import { expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { MockAdapterOptions } from "src/mock/createMockAdapter";
import { entitlement } from "src/utils/entitlement";
import { limit } from "src/utils/limit";
import { Perk } from "src/utils/Perk";

const schema = {
  premium: entitlement(),
  widgets: limit({ key: "max_widgets" }),
};

const createPerk = (options: MockAdapterOptions = {}) => {
  const mock = createMockAdapter(options);
  const perk = new Perk({ adapter: mock.adapter, schema });

  return { mock, perk, widgets: perk.limit("widgets") };
};

test("a limit is unknown before the first read, and the provider's amount after it", async () => {
  const { perk, widgets } = createPerk({ limits: { max_widgets: 5 } });

  expect(widgets.get()).toBe("unknown");
  await perk.start();
  expect(widgets.get()).toBe(5);
  expect(widgets.native.get()).toEqual({
    key: "max_widgets",
    access: "granted",
    limit: 5,
  });
});

test("unlimited comes through as it is, and a denied limit is none", async () => {
  const { mock, perk, widgets } = createPerk({
    limits: { max_widgets: "unlimited" },
  });

  await perk.start();
  expect(widgets.get()).toBe("unlimited");

  mock.entitlements.set("max_widgets", "denied");
  await perk.refresh();
  expect(widgets.get()).toBe(0);
});

test("a limit that is granted without an amount is unknown, and never unlimited or none", async () => {
  const { perk, widgets } = createPerk({
    entitlements: { max_widgets: "granted" },
  });

  await perk.start();
  expect(widgets.get()).toBe("unknown");
});

test("an amount that the provider does not stand by is unknown", async () => {
  const { perk, widgets } = createPerk({
    entitlements: { max_widgets: "unknown" },
    limits: { max_widgets: 5 },
  });

  await perk.start();
  expect(widgets.get()).toBe("unknown");
});

test("listeners run when the amount changes, and not when a refresh brings the same one", async () => {
  const { mock, perk, widgets } = createPerk({ limits: { max_widgets: 1 } });

  await perk.start();

  const listener = vi.fn();

  widgets.subscribe(listener);
  await perk.refresh();
  expect(listener).not.toHaveBeenCalled();

  mock.limits.set("max_widgets", 5);
  await perk.refresh();
  expect(listener).toHaveBeenCalledTimes(1);
});

test("a switch clears the amount before the provider is called", async () => {
  const { mock, perk, widgets } = createPerk({
    limits: { max_widgets: 5 },
    manual: { switches: true },
  });

  await perk.start();

  const switched = perk.identity("user_1");

  expect(widgets.get()).toBe("unknown");
  mock.switches[0]?.resolve();
  await switched;
  expect(widgets.get()).toBe(5);
});

test("the same handle comes back, and names of the other kind throw", () => {
  const { perk, widgets } = createPerk();
  const untyped: Perk = perk;

  expect(perk.limit("widgets")).toBe(widgets);
  expect(() => untyped.limit("premium")).toThrow(
    '"premium" is an entitlement, and no limit: perk.entitlement("premium"), or useEntitlement("premium").',
  );
  expect(() => untyped.entitlement("widgets")).toThrow(
    '"widgets" is a limit, and no entitlement: perk.limit("widgets"), or useLimit("widgets").',
  );
  expect(() => untyped.limit("gold")).toThrow(
    'Perk has no limit named "gold".',
  );
});

test("diagnostics list limits apart from entitlements", async () => {
  const { perk } = createPerk({ limits: { max_widgets: 5 } });

  await perk.start();
  expect(perk.diagnostics.get().entitlements).toHaveLength(1);
  expect(perk.diagnostics.get().limits).toEqual([
    { name: "widgets", key: "max_widgets", limit: 5, recheckAt: null },
  ]);
});
