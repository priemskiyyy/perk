import { expect, test, vi } from "vitest";

import { ValueStore } from "src/utils/common/ValueStore";

test("reads stay bound, and an unchanged value notifies nobody", () => {
  const store = new ValueStore(0);
  const { get, subscribe } = store;
  const listener = vi.fn();
  const stop = subscribe(listener);

  store.set(1);
  store.set(1);
  expect(get()).toBe(1);
  expect(listener).toHaveBeenCalledOnce();
  stop();
  stop();
  store.set(2);
  expect(listener).toHaveBeenCalledOnce();
});

test("removed listeners are skipped, and listeners added during a notification wait for the next change", () => {
  const store = new ValueStore(0);
  const later = vi.fn();
  const removed = vi.fn();

  let stopLater = () => {};

  const stopFirst = store.subscribe(() => {
    stopFirst();
    stopRemoved();
    stopLater();
    stopLater = store.subscribe(later);
  });

  const stopRemoved = store.subscribe(removed);

  store.set(1);
  expect(removed).not.toHaveBeenCalled();
  expect(later).not.toHaveBeenCalled();
  store.set(2);
  expect(later).toHaveBeenCalledOnce();
});

test.each([2, 0])(
  "a nested update delivers only the latest value %s to later listeners",
  (latest) => {
    const store = new ValueStore(0);
    const first: number[] = [];
    const second: number[] = [];

    store.subscribe(() => {
      first.push(store.get());

      if (store.get() === 1) {
        store.set(latest);
      }
    });
    store.subscribe(() => second.push(store.get()));
    store.set(1);
    expect(first).toEqual([1, latest]);
    expect(second).toEqual([latest]);
  },
);

test("a selection notifies only when the part it selects changes", () => {
  const store = new ValueStore({ access: "unknown", refreshing: false });
  const access = store.select((value) => value.access);
  const listener = vi.fn();

  access.subscribe(listener);
  store.set({ access: "unknown", refreshing: true });
  expect(listener).not.toHaveBeenCalled();

  store.set({ access: "granted", refreshing: true });
  expect(access.get()).toBe("granted");
  expect(listener).toHaveBeenCalledOnce();
});

test("a listener that throws or rejects stops neither later listeners nor later updates", async () => {
  const reported: Array<() => void> = [];

  vi.spyOn(globalThis, "queueMicrotask").mockImplementation((task) => {
    reported.push(task);
  });

  const store = new ValueStore(0);
  const failure = new Error("listener failed");
  const later = vi.fn();

  store.subscribe(() => {
    throw failure;
  });
  store.subscribe(() => Promise.reject(failure));
  store.subscribe(later);
  store.set(1);
  store.set(2);
  await Promise.resolve();
  await Promise.resolve();

  expect(later).toHaveBeenCalledTimes(2);
  expect(reported).toHaveLength(4);
  expect(reported[0]).toThrow(failure);
});

test("closing releases every listener, and later updates and subscriptions do nothing", () => {
  const store = new ValueStore(0);
  const listener = vi.fn();

  store.subscribe(listener);
  store.close();
  store.set(1);
  store.subscribe(listener);
  store.set(2);

  expect(store.get()).toBe(0);
  expect(listener).not.toHaveBeenCalled();
});
