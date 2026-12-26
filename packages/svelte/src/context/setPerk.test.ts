import { PerkError } from "@priemskiyyy/perk";
import { flushSync, mount, unmount } from "svelte";
import { expect, test } from "vitest";

import Probe from "src/context/Probe.fixture.svelte";
import Provider from "src/context/Provider.fixture.svelte";
import { countListeners, createPerk } from "src/stores/stores.fixture";

test("stores read names from the Perk set above, for access, status, amounts and native records", async () => {
  const { perk } = createPerk();
  const target = document.createElement("div");
  const component = mount(Provider, { target, props: { perk } });

  expect(target.textContent).toBe("unknown:true:idle:idle:unknown:null");

  await perk.start();
  flushSync();
  expect(target.textContent).toBe(
    'granted:true:ready:ready:5:{"key":"premium","access":"granted"}',
  );
  await unmount(component);
});

test("getPerk returns the Perk set above", async () => {
  const { perk } = createPerk();
  const target = document.createElement("div");
  const component = mount(Provider, { target, props: { perk } });

  expect(target.querySelector("output")?.dataset["provided"]).toBe("true");
  await unmount(component);
});

test("without setPerk above, a name is a configuration error that says what to do", () => {
  expect(() => mount(Probe, { target: document.createElement("div") })).toThrow(
    PerkError,
  );
  expect(() => mount(Probe, { target: document.createElement("div") })).toThrow(
    "Perk stores that take a name must be created below a component that calls setPerk(). Pass the handle instead to use them without one.",
  );
});

test("mounting and unmounting starts nothing, and releases every subscription", async () => {
  const { mock, perk } = createPerk();
  const listeners = countListeners(perk.status);

  const component = mount(Provider, {
    target: document.createElement("div"),
    props: { perk },
  });

  expect(listeners()).toBe(2);

  await unmount(component);
  expect(listeners()).toBe(0);
  expect(mock.sessions).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
});
