import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type {
  EntitlementAccess,
  ObservableValue,
  PerkEntitlement,
  PerkStatus,
} from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockAdapterOptions } from "@priemskiyyy/perk/mock";
import { vi } from "vitest";

export const createPerk = (options: MockAdapterOptions = {}) => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    limits: { widgets: 5, seats: "unlimited" },
    ...options,
  });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: {
      premium: entitlement(),
      exports: entitlement(),
      widgets: limit(),
      seats: limit(),
    },
  });

  return { mock, perk };
};

export const createObservable = <TValue>(
  initial: TValue,
  onSubscribe: () => void = () => {},
) => {
  let value = initial;

  const listeners = new Set<() => void>();

  const source: ObservableValue<TValue> = {
    get: () => value,
    subscribe: (listener) => {
      onSubscribe();
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };

  return {
    source,
    listeners: () => listeners.size,
    set: (next: TValue) => {
      value = next;

      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
};

export const createHandle = <TNative>(
  native: ObservableValue<TNative | null>,
  access: ObservableValue<EntitlementAccess> = createObservable<EntitlementAccess>(
    "unknown",
  ).source,
  status: ObservableValue<PerkStatus> = createObservable<PerkStatus>({
    state: "idle",
  }).source,
): PerkEntitlement<TNative> => ({
  get: access.get,
  subscribe: access.subscribe,
  status,
  native,
  refresh: async () => {},
});

export const countListeners = (value: ObservableValue<unknown>) => {
  const { subscribe } = value;

  let count = 0;

  vi.spyOn(value, "subscribe").mockImplementation((listener) => {
    const release = subscribe(listener);

    count += 1;

    return () => {
      count -= 1;
      release();
    };
  });

  return () => count;
};
