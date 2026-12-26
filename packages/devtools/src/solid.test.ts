import { createComponent, createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, expect, test } from "vitest";

import { PerkDevtools } from "src/solid";
import { createObservedPerk } from "src/utils/PerkDevtools.fixture";

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

test("the Solid wrapper mounts the inspector, follows another perk, and removes it on cleanup", () => {
  const first = createObservedPerk();
  const second = createObservedPerk();
  const [perk, setPerk] = createSignal(first.perk);
  const container = document.body.appendChild(document.createElement("div"));

  const dispose = render(
    () =>
      createComponent(PerkDevtools, {
        get perk() {
          return perk();
        },
      }),
    container,
  );

  const host = container.querySelector("[data-perk-devtools]");

  expect(
    host?.firstElementChild?.shadowRoot?.querySelector(
      "[aria-label='Perk devtools']",
    ),
  ).not.toBeNull();
  expect(first.live.count).toBe(1);

  setPerk(second.perk);
  expect(first.live.count).toBe(0);
  expect(second.live.count).toBe(1);

  dispose();
  expect(second.live.count).toBe(0);
  expect(host?.childElementCount).toBe(0);
  expect(first.mock.sessions).toEqual([]);
});
