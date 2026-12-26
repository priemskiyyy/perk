import { createComponent, createRoot, createSignal } from "solid-js";
import type { Accessor } from "solid-js";
import { expect, test } from "vitest";

import { PerkProvider } from "src/context/PerkProvider";
import { countListeners, createPerk } from "src/primitives/primitives.fixture";
import { useEntitlement } from "src/primitives/useEntitlement";
import { useEntitlementStatus } from "src/primitives/useEntitlementStatus";
import { useLimit } from "src/primitives/useLimit";
import { useNativeEntitlement } from "src/primitives/useNativeEntitlement";
import { usePerk } from "src/primitives/usePerk";
import { usePerkStatus } from "src/primitives/usePerkStatus";
import type { RegisteredPerk } from "src/types/Register";

const observeProvided = (perk: Accessor<RegisteredPerk>) =>
  createRoot((dispose) => {
    let read = () => "";

    createComponent(PerkProvider, {
      get perk() {
        return perk();
      },
      get children() {
        const premium = useEntitlement("premium");
        const exports = useEntitlement(() => "exports");
        const status = useEntitlementStatus("premium");
        const perkStatus = usePerkStatus();
        const native = useNativeEntitlement("premium");
        const widgets = useLimit("widgets");

        read = () =>
          [
            premium(),
            exports(),
            status().state,
            perkStatus().state,
            widgets(),
            JSON.stringify(native()),
          ].join(":");

        return null;
      },
    });

    return { read: () => read(), dispose };
  });

test("names read the provided Perk, for access, status, amounts and native records", async () => {
  const { perk } = createPerk();
  const observed = observeProvided(() => perk);

  expect(observed.read()).toBe("unknown:unknown:idle:idle:unknown:null");

  await perk.start();
  expect(observed.read()).toBe(
    'granted:denied:ready:ready:5:{"key":"premium","access":"granted"}',
  );
  observed.dispose();
});

test("a new Perk on the provider re-points every name", async () => {
  const first = createPerk();
  const second = createPerk({ entitlements: { exports: "granted" } });
  const [current, setCurrent] = createSignal<RegisteredPerk>(first.perk);

  await Promise.all([first.perk.start(), second.perk.start()]);

  const observed = observeProvided(current);

  expect(observed.read()).toMatch(/^granted:denied:/);

  setCurrent(second.perk);
  expect(observed.read()).toMatch(/^denied:granted:/);
  observed.dispose();
});

test("usePerk returns the provided Perk as an accessor", () => {
  const { perk } = createPerk();

  createRoot((dispose) => {
    createComponent(PerkProvider, {
      perk,
      get children() {
        expect(usePerk()()).toBe(perk);

        return null;
      },
    });
    dispose();
  });
});

test("without a provider, usePerk and names fail at once, with a message that says what to do", () => {
  const error = expect.objectContaining({
    name: "PerkError",
    code: "INVALID_CONFIGURATION",
    message:
      "Perk primitives that take a name must be used within a PerkProvider. Pass the handle instead to use them without one.",
  });

  createRoot((dispose) => {
    expect(() => usePerk()).toThrow(error);
    expect(() => usePerkStatus()).toThrow(error);
    expect(() => useEntitlement("premium")).toThrow(error);
    expect(() => useNativeEntitlement(() => "premium")).toThrow(error);
    expect(() => useLimit("widgets")).toThrow(error);
    dispose();
  });
});

test("an undeclared name is the Perk's own configuration error, once mounted", () => {
  const { perk } = createPerk();
  const disposals: (() => void)[] = [];

  expect(() =>
    createRoot((dispose) => {
      disposals.push(dispose);
      createComponent(PerkProvider, {
        perk,
        get children() {
          useEntitlement("gold");

          return null;
        },
      });
    }),
  ).toThrow('Perk has no entitlement named "gold".');

  for (const dispose of disposals) {
    dispose();
  }
});

test("mounting the provider and every primitive starts nothing and opens nothing", () => {
  const { mock, perk } = createPerk();

  observeProvided(() => perk).dispose();
  expect(mock.sessions).toEqual([]);
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
});

test("cleaning up releases every subscription the primitives made", () => {
  const { perk } = createPerk();
  const listeners = countListeners(perk.status);
  const observed = observeProvided(() => perk);

  expect(listeners()).toBe(2);

  observed.dispose();
  expect(listeners()).toBe(0);
});
