import type { EntitlementAccess, PerkStatus } from "@priemskiyyy/perk";
import { derived, get } from "svelte/store";
import { expect, test, vi } from "vitest";

import { entitlementStatusStore } from "src/stores/entitlementStatusStore";
import { entitlementStore } from "src/stores/entitlementStore";
import { limitStore } from "src/stores/limitStore";
import { nativeEntitlementStore } from "src/stores/nativeEntitlementStore";
import {
  createHandle,
  createObservable,
  createPerk,
} from "src/stores/stores.fixture";

const READY: PerkStatus = {
  state: "ready",
  refreshing: false,
  evidence: {
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
    observedAt: 0,
  },
};

test("a store is lazy, replays the current value at once, and works with get and derived", () => {
  const native = createObservable<number | null>(1);
  const store = nativeEntitlementStore(createHandle(native.source));

  expect(native.listeners()).toBe(0);
  native.set(2);
  expect(get(store)).toBe(2);
  expect(get(derived(store, (next) => (next ?? 0) * 2))).toBe(4);
  expect(native.listeners()).toBe(0);

  const values: (number | null)[] = [];
  const stop = store.subscribe((next) => values.push(next));

  expect(values).toEqual([2]);
  native.set(3);
  expect(values).toEqual([2, 3]);
  stop();
  native.set(4);
  expect(get(store)).toBe(4);
  expect(native.listeners()).toBe(0);
});

test("the same callback subscribed twice holds two registrations", () => {
  const access = createObservable<EntitlementAccess>("denied");

  const store = entitlementStore(
    createHandle(createObservable(null).source, access.source),
  );

  const listener = vi.fn();
  const first = store.subscribe(listener);
  const second = store.subscribe(listener);

  expect(access.listeners()).toBe(2);
  first();
  first();
  access.set("granted");
  expect(listener.mock.calls).toEqual([["denied"], ["denied"], ["granted"]]);
  expect(access.listeners()).toBe(1);
  second();
  expect(access.listeners()).toBe(0);
});

test("a change made while the store subscribes is not missed", () => {
  const native = createObservable<boolean | null>(false, () => {
    native.set(true);
  });

  const listener = vi.fn();

  const stop = nativeEntitlementStore(createHandle(native.source)).subscribe(
    listener,
  );

  expect(listener.mock.calls).toEqual([[true]]);
  stop();
});

test("a selection hides updates that leave it unchanged", () => {
  const status = createObservable<PerkStatus>(READY);

  const states = entitlementStatusStore(
    createHandle(createObservable(null).source, undefined, status.source),
    (current) => current.state,
  );

  const selected: string[] = [];
  const stop = states.subscribe((next) => selected.push(next));

  status.set({ ...READY, refreshing: true });
  status.set({ ...READY, refreshing: false });
  expect(selected).toEqual(["ready"]);

  status.set({ state: "disposed" });
  expect(selected).toEqual(["ready", "disposed"]);
  stop();
});

test("a changed value tells Svelte to invalidate first", () => {
  const native = createObservable<{ count: number } | null>({ count: 1 });
  const invalidated = vi.fn();
  const listener = vi.fn();

  const stop = nativeEntitlementStore(createHandle(native.source)).subscribe(
    listener,
    invalidated,
  );

  native.set({ count: 2 });
  expect(invalidated).toHaveBeenCalledOnce();
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
});

test("a selection keeps Object.is semantics, so signed zero is a change", () => {
  const access = createObservable<EntitlementAccess>("denied");

  const store = entitlementStore(
    createHandle(createObservable(null).source, access.source),
    (current) => (current === "granted" ? 0 : -0),
  );

  const values: number[] = [];
  const stop = store.subscribe((next) => values.push(next));

  access.set("granted");
  expect(values).toHaveLength(2);
  expect(Object.is(values[0], -0)).toBe(true);
  expect(Object.is(values[1], 0)).toBe(true);
  stop();
});

test("access, status and native records notify independently", () => {
  const access = createObservable<EntitlementAccess>("granted");
  const status = createObservable<PerkStatus>({ state: "idle" });
  const native = createObservable<{ plan: string } | null>(null);
  const handle = createHandle(native.source, access.source, status.source);
  const accesses = vi.fn();
  const states = vi.fn();
  const records = vi.fn();

  const stops = [
    entitlementStore(handle).subscribe(accesses),
    entitlementStatusStore(handle, (current) => current.state).subscribe(
      states,
    ),
    nativeEntitlementStore(handle).subscribe(records),
  ];

  status.set(READY);
  native.set({ plan: "pro" });
  expect(accesses.mock.calls).toEqual([["granted"]]);
  expect(states.mock.calls).toEqual([["idle"], ["ready"]]);
  expect(records.mock.calls).toEqual([[null], [{ plan: "pro" }]]);

  for (const stop of stops) {
    stop();
  }
});

test("a first subscriber that throws leaves no registration behind", () => {
  const access = createObservable<EntitlementAccess>("granted");

  const store = entitlementStore(
    createHandle(createObservable(null).source, access.source),
  );

  expect(() =>
    store.subscribe(() => {
      throw new Error("subscriber");
    }),
  ).toThrow("subscriber");
  expect(access.listeners()).toBe(0);
});

test("after release a retained callback never runs the selection, not even during the source's own cleanup", () => {
  const retained: (() => void)[] = [];

  const access = {
    get: (): EntitlementAccess => "granted",
    subscribe: (listener: () => void) => {
      retained.push(listener);

      return listener;
    },
  };

  const select = vi.fn((current: EntitlementAccess) => current);

  const stop = entitlementStore(
    createHandle(createObservable(null).source, access),
    select,
  ).subscribe(() => {});

  const calls = select.mock.calls.length;

  stop();

  for (const notify of retained) {
    notify();
  }

  expect(select).toHaveBeenCalledTimes(calls);
});

test("a selection that throws after registering leaves no registration behind", () => {
  const access = createObservable<EntitlementAccess>("denied", () => {
    access.set("granted");
  });

  const store = entitlementStore(
    createHandle(createObservable(null).source, access.source),
    (current) => {
      if (current === "granted") {
        throw new Error("selection");
      }

      return current;
    },
  );

  expect(() => store.subscribe(() => {})).toThrow("selection");
  expect(access.listeners()).toBe(0);
});

test("a limit reads unknown, then its amount, and notifies only when the amount or its selection changes", async () => {
  const { mock, perk } = createPerk();
  const amounts: (number | string)[] = [];
  const full: boolean[] = [];

  const stops = [
    limitStore(perk.limit("widgets")).subscribe((next) => amounts.push(next)),
    limitStore(perk.limit("widgets"), (amount) => amount === 0).subscribe(
      (next) => full.push(next),
    ),
  ];

  await perk.start();
  await perk.refresh();
  expect(amounts).toEqual(["unknown", 5]);

  mock.limits.set("widgets", "unlimited");
  await perk.refresh();
  mock.entitlements.set("widgets", "denied");
  await perk.refresh();
  expect(amounts).toEqual(["unknown", 5, "unlimited", 0]);
  expect(full).toEqual([false, true]);

  for (const stop of stops) {
    stop();
  }
});

test("stores observe a real Perk, notify only when access changes, and never start or dispose it", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const premium = perk.entitlement("premium");
  const accesses: EntitlementAccess[] = [];
  const records: unknown[] = [];

  const stops = [
    entitlementStore(premium).subscribe((next) => accesses.push(next)),
    nativeEntitlementStore(premium).subscribe((next) => records.push(next)),
  ];

  expect(get(entitlementStatusStore(premium))).toEqual({ state: "idle" });
  expect(mock.sessions).toEqual([]);

  const started = perk.start();

  mock.reads[0]?.resolve();
  await started;

  const refreshed = perk.refresh();

  mock.reads[1]?.resolve();
  await refreshed;
  expect(accesses).toEqual(["unknown", "granted"]);
  expect(records[0]).toBeNull();
  expect(records.at(-1)).toEqual({ key: "premium", access: "granted" });

  for (const stop of stops) {
    stop();
  }

  expect(mock.sessions[0]?.disposed).toBe(false);
  perk.dispose();
  expect(mock.sessions[0]?.disposed).toBe(true);
});
