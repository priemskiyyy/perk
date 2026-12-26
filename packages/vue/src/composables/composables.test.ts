import { afterEach, expect, test, vi } from "vitest";
import {
  computed,
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  shallowRef,
  watchEffect,
} from "vue";
import { renderToString } from "vue/server-renderer";

import {
  createObservable,
  createPerk,
  mount,
  unmountAll,
} from "src/composables/composables.fixture";
import { useObservableValue } from "src/composables/internal/useObservableValue";
import { useEntitlement } from "src/composables/useEntitlement";
import { useEntitlementStatus } from "src/composables/useEntitlementStatus";
import { useLimit } from "src/composables/useLimit";
import { useNativeEntitlement } from "src/composables/useNativeEntitlement";

afterEach(unmountAll);

test("composables observe access, status and native records, and never start or dispose the Perk", async () => {
  const { mock, perk } = createPerk();
  const premium = perk.entitlement("premium");

  const view = mount(() => ({
    access: useEntitlement(premium),
    status: useEntitlementStatus(premium),
    native: useNativeEntitlement(premium),
  }));

  expect(view.value.access.value).toBe("unknown");
  expect(view.value.status.value).toEqual({ state: "idle" });
  expect(view.value.native.value).toBeNull();
  expect(mock.sessions).toEqual([]);

  await perk.start();
  expect(view.value.access.value).toBe("granted");
  expect(view.value.status.value).toMatchObject({ state: "ready" });
  expect(view.value.native.value).toEqual({
    key: "premium",
    access: "granted",
  });

  view.unmount();
  expect(mock.sessions[0]?.disposed).toBe(false);
  perk.dispose();
  expect(mock.sessions[0]?.disposed).toBe(true);
});

test("access notifies when it changes, and not when a refresh starts or ends", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const seen: string[] = [];

  mount(() => {
    const access = useEntitlement(perk.entitlement("premium"));

    watchEffect(() => seen.push(access.value), { flush: "sync" });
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

    watchEffect(() => seen.push(amount.value), { flush: "sync" });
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

  expect(view.value.value).toEqual({ state: "loading", operation: "start" });
  mock.reads[0]?.resolve();
  await started;
  expect(view.value.value).toMatchObject({ state: "ready", refreshing: false });

  perk.refresh().catch(() => {});
  expect(view.value.value).toMatchObject({ state: "ready", refreshing: true });
});

test("a ref or a getter re-points the composable to another handle", async () => {
  const { perk } = createPerk();
  const handle = shallowRef(perk.entitlement("premium"));
  const limited = shallowRef(perk.limit("widgets"));

  const view = mount(() => ({
    access: useEntitlement(handle),
    native: useNativeEntitlement(() => handle.value),
    amount: useLimit(limited),
  }));

  await perk.start();
  expect(view.value.access.value).toBe("granted");

  handle.value = perk.entitlement("exports");
  expect(view.value.access.value).toBe("denied");
  expect(view.value.native.value).toEqual({ key: "exports", access: "denied" });

  limited.value = perk.limit("seats");
  expect(view.value.amount.value).toBe("unlimited");
});

test("a new source releases the old subscription, and a released one changes nothing", () => {
  const first = createObservable(1);
  const second = createObservable(2);
  const source = shallowRef(first.source);
  const view = mount(() => useObservableValue(() => source.value, 0));

  expect(first.listeners()).toBe(1);
  source.value = second.source;
  expect(view.value.value).toBe(2);
  expect(first.listeners()).toBe(0);

  first.notifyRemoved();
  expect(view.value.value).toBe(2);
  second.set(3);
  expect(view.value.value).toBe(3);

  view.unmount();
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

  expect(view.value.value).toBe(2);
});

test("a computed selection over a composable keeps Vue's stability", async () => {
  const observable = createObservable({ count: 1, noise: 0 });
  const changed = vi.fn();

  const view = mount(() => {
    const value = useObservableValue(() => observable.source, {
      count: 0,
      noise: 0,
    });

    const count = computed(() => value.value.count);

    watchEffect(() => changed(count.value));

    return count;
  });

  await nextTick();
  changed.mockClear();
  observable.set({ count: 1, noise: 2 });
  await nextTick();
  expect(changed).not.toHaveBeenCalled();

  observable.set({ count: 3, noise: 2 });
  await nextTick();
  expect(view.value.value).toBe(3);
  expect(changed).toHaveBeenCalledOnce();
});

test("a server render reads the initial value and subscribes to nothing", async () => {
  const observable = createObservable(7);

  const app = createSSRApp(
    defineComponent(() => {
      const value = useObservableValue(() => observable.source, 0);

      return () => h("span", value.value);
    }),
  );

  expect(await renderToString(app)).toBe("<span>0</span>");
  expect(observable.listeners()).toBe(0);
});

test("outside component setup a composable refuses to run, so every subscription has an owner", () => {
  expect(() => useObservableValue(() => createObservable(1).source, 0)).toThrow(
    expect.objectContaining({
      code: "INVALID_CONFIGURATION",
      message: "Perk composables must run during component setup.",
    }),
  );
});
