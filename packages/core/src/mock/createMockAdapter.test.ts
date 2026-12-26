import { expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";

const signal = new AbortController().signal;

test("a snapshot decides from the provider's state when it was taken, and a key the provider does not hold is denied", async () => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted", ai: "unknown" },
    recheckAt: { premium: 10 },
  });

  const session = mock.adapter.open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  const snapshot = await session.read({ mode: "normal", signal });

  mock.entitlements.set("premium", "denied");

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { key: "premium", access: "granted" },
    recheckAt: 10,
  });
  expect(snapshot.entitlement("ai").access).toBe("unknown");
  expect(snapshot.entitlement("exports").access).toBe("denied");
  expect(snapshot.identity).toBe(mock.identity);
});

test("switching is idempotent, and every new anonymous subject has a key of its own", async () => {
  const mock = createMockAdapter();

  const session = mock.adapter.open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  const first = mock.identity;

  await session.identity?.(null, { signal });
  expect(mock.identity).toBe(first);

  await session.identity?.("user_1", { signal });
  await session.identity?.("user_1", { signal });
  expect(mock.identity).toEqual({ id: "user_1", key: "user_1" });

  await session.identity?.(null, { signal });
  expect(mock.identity.id).toBeNull();
  expect(mock.identity.key).not.toBe(first.key);
});

test("manual reads and switches wait for the test, and settle only once", async () => {
  const mock = createMockAdapter({ manual: { reads: true, switches: true } });

  const session = mock.adapter.open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  const read = session.read({ mode: "refresh", signal });
  const switched = session.identity?.("user_1", { signal });

  expect(mock.reads.map((entry) => entry.settled)).toEqual([false]);
  expect(mock.identity.id).toBeNull();

  mock.switches[0]?.resolve();
  mock.switches[0]?.reject(new Error("too late"));
  await switched;
  expect(mock.identity.id).toBe("user_1");

  mock.reads[0]?.reject(new Error("offline"));
  mock.reads[0]?.resolve();
  await expect(read).rejects.toThrow("offline");
});

test("a provider change reaches open sessions only, while Perk's own invalidate stays reachable", () => {
  const mock = createMockAdapter();
  const calls: string[] = [];

  const first = mock.adapter.open({
    keys: [],
    invalidate: () => calls.push("first"),
    now: Date.now,
  });

  mock.adapter.open({
    keys: [],
    invalidate: () => calls.push("second"),
    now: Date.now,
  });
  first.dispose();
  mock.update();
  mock.sessions[0]?.invalidate();

  expect(calls).toEqual(["second", "first"]);
  expect(mock.sessions.map((session) => session.disposed)).toEqual([
    true,
    false,
  ]);
});

test("a fixed provider has no identity to switch", () => {
  const mock = createMockAdapter({ fixed: true });

  expect(
    mock.adapter.open({ keys: [], invalidate: () => {}, now: Date.now }),
  ).not.toHaveProperty("identity");
});

test("a switch that was answered cannot take the subject back later", async () => {
  const mock = createMockAdapter({ manual: { switches: true } });
  const { signal } = new AbortController();

  const { identity } = mock.adapter.open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  const switched = [
    identity?.("user_a", { signal }),
    identity?.("user_b", { signal }),
  ];

  const [first, second] = mock.switches;

  first?.resolve();
  second?.resolve();
  first?.resolve();
  await Promise.all(switched);
  expect(mock.identity.id).toBe("user_b");
});
