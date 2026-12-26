import { createEffect, createMemo, createRoot, createSignal } from "solid-js";
import { afterEach, expect, test, vi } from "vitest";

import { useObservableValue } from "src/primitives/internal/useObservableValue";
import {
  createObservable,
  createPerk,
} from "src/primitives/primitives.fixture";
import { useEntitlement } from "src/primitives/useEntitlement";
import { useEntitlementStatus } from "src/primitives/useEntitlementStatus";
import { useLimit } from "src/primitives/useLimit";
import { useNativeEntitlement } from "src/primitives/useNativeEntitlement";

const disposals: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposals.splice(0)) {
    dispose();
  }
});

const mount = <TValue>(observe: () => TValue) =>
  createRoot((dispose) => {
    disposals.push(dispose);

    return { value: observe(), dispose };
  });

test("primitives observe access, status and native records, and never start or dispose the Perk", async () => {
  const { mock, perk } = createPerk();
  const premium = perk.entitlement("premium");

  const view = mount(() => ({
    access: useEntitlement(premium),
    status: useEntitlementStatus(premium),
    native: useNativeEntitlement(premium),
  }));

  expect(view.value.access()).toBe("unknown");
  expect(view.value.status()).toEqual({ state: "idle" });
  expect(view.value.native()).toBeNull();
  expect(mock.sessions).toEqual([]);

  await perk.start();
  expect(view.value.access()).toBe("granted");
  expect(view.value.status()).toMatchObject({ state: "ready" });
  expect(view.value.native()).toEqual({ key: "premium", access: "granted" });

  view.dispose();
  expect(mock.sessions[0]?.disposed).toBe(false);
  perk.dispose();
  expect(mock.sessions[0]?.disposed).toBe(true);
});

test("until mount a started Perk still reads unknown, so hydration claims the server markup as it is", async () => {
  const { perk } = createPerk();
  const seen: string[] = [];

  await perk.start();

  const view = mount(() => {
    const access = useEntitlement(perk.entitlement("premium"));

    seen.push(access());

    return access;
  });

  expect(seen).toEqual(["unknown"]);
  expect(view.value()).toBe("granted");
});

test("access notifies when it changes, and not when a refresh starts or ends", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const seen: string[] = [];

  mount(() => {
    const access = useEntitlement(perk.entitlement("premium"));

    createEffect(() => seen.push(access()));
  });

  const started = perk.start();

  mock.reads[0]?.resolve();
  await started;

  const refreshed = perk.refresh();

  mock.reads[1]?.resolve();
  await refreshed;
  mock.entitlements.set("premium", "denied");
  mock.update();
  mock.reads[2]?.resolve();
  await vi.waitFor(() =>
    expect(seen).toEqual(["unknown", "granted", "denied"]),
  );
});

test("a limit reads unknown, then its amount, and notifies only when the amount changes", async () => {
  const { mock, perk } = createPerk();
  const seen: (number | string)[] = [];

  mount(() => {
    const amount = useLimit(perk.limit("widgets"));

    createEffect(() => seen.push(amount()));
  });

  await perk.start();
  await perk.refresh();
  expect(seen).toEqual(["unknown", 5]);

  mock.limits.set("widgets", "unlimited");
  await perk.refresh();
  mock.entitlements.set("widgets", "denied");
  await perk.refresh();
  expect(seen).toEqual(["unknown", 5, "unlimited", 0]);
});

test("the status follows a refresh while it runs", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const view = mount(() => useEntitlementStatus(perk.entitlement("premium")));
  const started = perk.start();

  expect(view.value()).toEqual({ state: "loading", operation: "start" });
  mock.reads[0]?.resolve();
  await started;
  expect(view.value()).toMatchObject({ state: "ready", refreshing: false });

  perk.refresh().catch(() => {});
  expect(view.value()).toMatchObject({ state: "ready", refreshing: true });
});

test("an accessor re-points the primitive to another handle", async () => {
  const { perk } = createPerk();
  const [handle, setHandle] = createSignal(perk.entitlement("premium"));
  const [limited, setLimited] = createSignal(perk.limit("widgets"));

  const view = mount(() => ({
    access: useEntitlement(handle),
    native: useNativeEntitlement(handle),
    amount: useLimit(limited),
  }));

  await perk.start();
  expect(view.value.access()).toBe("granted");

  setHandle(perk.entitlement("exports"));
  expect(view.value.access()).toBe("denied");
  expect(view.value.native()).toEqual({ key: "exports", access: "denied" });

  setLimited(perk.limit("seats"));
  expect(view.value.amount()).toBe("unlimited");
});

test("a new source releases the old subscription, and a released one changes nothing", () => {
  const first = createObservable(1);
  const second = createObservable(2);
  const [source, setSource] = createSignal(first.source);
  const view = mount(() => useObservableValue(source, 0));

  expect(first.listeners()).toBe(1);
  setSource(second.source);
  expect(view.value()).toBe(2);
  expect(first.listeners()).toBe(0);

  first.notifyRemoved();
  expect(view.value()).toBe(2);
  second.set(3);
  expect(view.value()).toBe(3);

  view.dispose();
  expect(second.listeners()).toBe(0);
});

test("a change made while subscribing is not missed", () => {
  let value = 1;

  const view = mount(() =>
    useObservableValue(
      () => ({
        get: () => value,
        subscribe: () => {
          value = 2;

          return () => {};
        },
      }),
      0,
    ),
  );

  expect(view.value()).toBe(2);
});

test("a memo over a primitive keeps Solid's equality", () => {
  const observable = createObservable({ count: 1, noise: 0 });
  const changed = vi.fn();

  const view = mount(() => {
    const value = useObservableValue(() => observable.source, {
      count: 0,
      noise: 0,
    });

    const count = createMemo(() => value().count);

    createEffect(() => changed(count()));

    return count;
  });

  changed.mockClear();
  observable.set({ count: 1, noise: 2 });
  expect(changed).not.toHaveBeenCalled();

  observable.set({ count: 3, noise: 2 });
  expect(view.value()).toBe(3);
  expect(changed).toHaveBeenCalledOnce();
});

test("outside a reactive owner a primitive refuses to run, so every subscription has cleanup", () => {
  expect(() => useObservableValue(() => createObservable(1).source, 0)).toThrow(
    expect.objectContaining({
      code: "INVALID_CONFIGURATION",
      message: "Perk primitives must run within a reactive owner.",
    }),
  );
});
