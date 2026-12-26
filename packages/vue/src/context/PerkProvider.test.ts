import { PerkError } from "@priemskiyyy/perk";
import type { ObservableValue } from "@priemskiyyy/perk";
import { afterEach, expect, test, vi } from "vitest";
import { createApp, h, nextTick, shallowRef } from "vue";
import type { Component } from "vue";

import { createPerk } from "src/composables/composables.fixture";
import { useEntitlement } from "src/composables/useEntitlement";
import { useEntitlementStatus } from "src/composables/useEntitlementStatus";
import { useLimit } from "src/composables/useLimit";
import { useNativeEntitlement } from "src/composables/useNativeEntitlement";
import { usePerk } from "src/composables/usePerk";
import { usePerkStatus } from "src/composables/usePerkStatus";
import { PerkProvider } from "src/context/PerkProvider";
import type { RegisteredPerk } from "src/types/Register";

const roots: HTMLElement[] = [];

afterEach(() => {
  roots.splice(0);
});

const Probe = {
  setup() {
    const premium = useEntitlement("premium");
    const exports = useEntitlement(() => "exports");
    const status = useEntitlementStatus("premium");
    const perkStatus = usePerkStatus();
    const native = useNativeEntitlement("premium");
    const widgets = useLimit("widgets");

    return () =>
      h(
        "output",
        [
          premium.value,
          exports.value,
          status.value.state,
          perkStatus.value.state,
          widgets.value,
          JSON.stringify(native.value),
        ].join(":"),
      );
  },
};

const provided = (perk: () => RegisteredPerk, child: Component) => ({
  render: () => h(PerkProvider, { perk: perk() }, () => h(child)),
});

const mount = (component: Component) => {
  const root = document.createElement("div");
  const app = createApp(component);

  app.mount(root);
  roots.push(root);

  return { root, app };
};

const countListeners = (value: ObservableValue<unknown>) => {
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

test("names read the provided Perk, for access, status, amounts and native records", async () => {
  const { perk } = createPerk();
  const { root, app } = mount(provided(() => perk, Probe));

  await nextTick();
  expect(root.textContent).toBe("unknown:unknown:idle:idle:unknown:null");

  await perk.start();
  await nextTick();
  expect(root.textContent).toBe(
    'granted:denied:ready:ready:5:{"key":"premium","access":"granted"}',
  );
  app.unmount();
});

test("a new Perk on the provider re-points every name", async () => {
  const first = createPerk();
  const second = createPerk({ entitlements: { exports: "granted" } });
  const current = shallowRef(first.perk);

  await Promise.all([first.perk.start(), second.perk.start()]);

  const { root, app } = mount(provided(() => current.value, Probe));

  await nextTick();
  expect(root.textContent).toMatch(/^granted:denied:/);

  current.value = second.perk;
  await nextTick();
  expect(root.textContent).toMatch(/^denied:granted:/);
  app.unmount();
});

test("usePerk returns the provided Perk as a ref", () => {
  const { perk } = createPerk();
  const seen: unknown[] = [];

  const Reader = {
    setup() {
      seen.push(usePerk().value);

      return () => h("span");
    },
  };

  const { app } = mount(provided(() => perk, Reader));

  expect(seen).toEqual([perk]);
  app.unmount();
});

test("without a provider, usePerk and names fail during setup, with a message that says what to do", async () => {
  const errors: unknown[] = [];
  const infos: string[] = [];

  for (const Component of [
    { setup: () => usePerk(), render: () => null },
    { setup: () => usePerkStatus(), render: () => null },
    {
      setup: () => {
        useEntitlement("premium");
      },
      render: () => null,
    },
    {
      setup: () => {
        useLimit("widgets");
      },
      render: () => null,
    },
  ]) {
    const app = createApp(Component);

    app.config.errorHandler = (error, _instance, info) => {
      errors.push(error);
      infos.push(info);
    };

    app.mount(document.createElement("div"));
    await nextTick();
    app.unmount();
  }

  expect(infos).toEqual(Array(4).fill("setup function"));

  for (const error of errors) {
    expect(error).toBeInstanceOf(PerkError);
    expect(error).toMatchObject({
      code: "INVALID_CONFIGURATION",
      message:
        "Perk composables that take a name must be used within a PerkProvider. Pass the handle instead to use them without one.",
    });
  }
});

test.each([
  [
    "gold",
    () => useEntitlement("gold"),
    'Perk has no entitlement named "gold".',
  ],
  [
    "premium",
    () => useLimit("premium"),
    '"premium" is an entitlement, and no limit: perk.entitlement("premium"), or useEntitlement("premium").',
  ],
])(
  "the undeclared name %s is the Perk's own configuration error",
  (_name, observe, message) => {
    const { perk } = createPerk();
    const errors: unknown[] = [];

    const Reader = {
      setup: () => {
        observe();
      },
      render: () => null,
    };

    const app = createApp(provided(() => perk, Reader));

    app.config.errorHandler = (error) => {
      errors.push(error);
    };

    app.mount(document.createElement("div"));
    expect(errors).toEqual([expect.objectContaining({ message })]);
    app.unmount();
  },
);

test("mounting the provider and every composable starts nothing and opens nothing", () => {
  const { mock, perk } = createPerk();
  const { app } = mount(provided(() => perk, Probe));

  app.unmount();
  expect(mock.sessions).toEqual([]);
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
});

test("unmounting releases every subscription the composables made", () => {
  const { perk } = createPerk();
  const listeners = countListeners(perk.status);
  const { app } = mount(provided(() => perk, Probe));

  expect(listeners()).toBe(2);

  app.unmount();
  expect(listeners()).toBe(0);
});
