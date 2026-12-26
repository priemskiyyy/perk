import { expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { entitlement } from "src/utils/entitlement";
import { Perk } from "src/utils/Perk";
import {
  createPerk,
  flushMicrotasks,
  readAt,
  schema,
} from "src/utils/Perk.fixture";

test("granted, denied and unknown from the provider come through unchanged", async () => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted", pro_exports: "denied", ai: "unknown" },
  });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: { ...schema, ai: entitlement() },
  });

  await perk.start();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  expect(perk.entitlement("ai").get()).toBe("unknown");
});

test("Perk asks the snapshot for each requested key once, and for no other", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const started = perk.start();
  const snapshot = mock.snapshot();
  const entitlement = vi.fn(snapshot.entitlement);

  readAt(mock, 0).resolve({ ...snapshot, entitlement });
  await started;

  expect(entitlement.mock.calls).toEqual([["premium"], ["pro_exports"]]);
});

test("a decision the adapter cannot give fails the read, and access stays unknown", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const failure = new Error("malformed CustomerInfo");
  const started = perk.start();

  readAt(mock, 0).resolve({
    ...mock.snapshot(),
    entitlement: () => {
      throw failure;
    },
  });

  await expect(started).rejects.toMatchObject({
    code: "READ_FAILED",
    cause: failure,
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.snapshot.get()).toBeNull();
});

test("names like __proto__, constructor and toString are ordinary entitlements", async () => {
  const mock = createMockAdapter();

  mock.entitlements.set("constructor", "granted");

  const perk = new Perk({
    adapter: mock.adapter,
    schema: {
      ["__proto__"]: entitlement(),
      constructor: entitlement(),
      toString: entitlement(),
    },
  });

  await perk.start();

  expect(mock.sessions[0]?.keys).toEqual([
    "__proto__",
    "constructor",
    "toString",
  ]);
  expect(perk.entitlement("__proto__").get()).toBe("denied");
  expect(perk.entitlement("constructor").get()).toBe("granted");
  expect(perk.entitlement("toString").get()).toBe("denied");
  // @ts-expect-error -- inherited names are not declared entitlements.
  expect(() => perk.entitlement("hasOwnProperty")).toThrow(
    'Perk has no entitlement named "hasOwnProperty".',
  );
});

test("access listeners run only when access changes, not when a refresh starts or ends", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const started = perk.start();

  readAt(mock, 0).resolve();
  await started;

  const access = vi.fn();
  const status = vi.fn();

  perk.entitlement("premium").subscribe(access);
  perk.status.subscribe(status);

  const refreshed = perk.refresh();

  expect(perk.status.get()).toMatchObject({ state: "ready", refreshing: true });
  readAt(mock, 1).resolve();
  await refreshed;

  expect(access).not.toHaveBeenCalled();
  expect(status).toHaveBeenCalledTimes(2);

  mock.entitlements.set("premium", "denied");
  mock.update();
  readAt(mock, 2).resolve();
  await flushMicrotasks();

  expect(perk.entitlement("premium").get()).toBe("denied");
  expect(access).toHaveBeenCalledOnce();
});

test("a listener subscribed during a notification waits for the next change", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  const late = vi.fn();
  const premium = perk.entitlement("premium");

  premium.subscribe(() => {
    premium.subscribe(late);
  });
  await perk.start();
  expect(late).not.toHaveBeenCalled();

  mock.entitlements.set("premium", "denied");
  mock.update();
  await flushMicrotasks();
  expect(late).toHaveBeenCalledOnce();
});

test("native records follow the accepted snapshot, per entitlement and whole", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted", pro_exports: "denied" },
  });

  await perk.start();

  expect(perk.entitlement("premium").native.get()).toEqual({
    key: "premium",
    access: "granted",
  });
  expect(perk.entitlement("exports").native.get()).toEqual({
    key: "pro_exports",
    access: "denied",
  });
  expect(perk.snapshot.get()).toEqual({
    identity: mock.identity,
    entitlements: { premium: "granted", pro_exports: "denied" },
  });
});

test("a listener that throws or rejects stops neither later listeners nor later updates", async () => {
  const reported: Array<() => void> = [];

  vi.spyOn(globalThis, "queueMicrotask").mockImplementation((task) => {
    reported.push(task);
  });

  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });
  const failure = new Error("render failed");
  const later = vi.fn();
  const premium = perk.entitlement("premium");

  premium.subscribe(() => {
    throw failure;
  });
  premium.subscribe(later);
  await perk.start();

  mock.entitlements.set("premium", "denied");
  mock.update();
  await new Promise((resolve) => setTimeout(resolve, 0));

  expect(later).toHaveBeenCalledTimes(2);
  expect(perk.entitlement("premium").get()).toBe("denied");
  expect(reported).toHaveLength(2);
  expect(reported[0]).toThrow(failure);
});
