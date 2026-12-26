import { afterEach, expect, test } from "vitest";

import { createDevtools } from "src/svelte";
import { createObservedPerk } from "src/utils/PerkDevtools.fixture";

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

test("the Svelte attachment mounts the inspector into its element, and its cleanup removes it", () => {
  const { mock, perk, live } = createObservedPerk();
  const element = document.body.appendChild(document.createElement("div"));
  const detach = createDevtools({ perk })(element);

  expect(
    element.firstElementChild?.shadowRoot?.querySelector(
      "[aria-label='Perk devtools']",
    ),
  ).not.toBeNull();
  expect(live.count).toBe(1);

  detach();
  expect(live.count).toBe(0);
  expect(element.childElementCount).toBe(0);
  expect(mock.sessions).toEqual([]);
});
