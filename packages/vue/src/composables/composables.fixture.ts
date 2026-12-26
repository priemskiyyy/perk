import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type { ObservableValue } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockAdapterOptions } from "@priemskiyyy/perk/mock";
import { createApp, defineComponent, h } from "vue";
import type { App } from "vue";

const apps = new Set<App>();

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

export const createObservable = <TValue>(initial: TValue) => {
  let value = initial;

  const listeners = new Set<() => void>();
  const removed: (() => void)[] = [];

  const source: ObservableValue<TValue> = {
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
        removed.push(listener);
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
    notifyRemoved: () => {
      for (const listener of removed) {
        listener();
      }
    },
  };
};

export const mount = <TValue>(observe: () => TValue) => {
  let result: { value: TValue } | undefined;

  const app = createApp(
    defineComponent(() => {
      result = { value: observe() };

      return () => h("div");
    }),
  );

  app.mount(document.createElement("div"));
  apps.add(app);

  if (result === undefined) {
    throw new Error("Component setup did not run.");
  }

  return {
    value: result.value,
    unmount: () => {
      apps.delete(app);
      app.unmount();
    },
  };
};

export const unmountAll = () => {
  for (const app of apps) {
    app.unmount();
  }

  apps.clear();
};
