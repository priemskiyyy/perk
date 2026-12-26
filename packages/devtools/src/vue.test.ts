import { afterEach, expect, test } from "vitest";
import { createApp, createSSRApp, h, nextTick, shallowRef } from "vue";
import { renderToString } from "vue/server-renderer";

import { createObservedPerk } from "src/utils/PerkDevtools.fixture";
import { PerkDevtools } from "src/vue";

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

test("the Vue wrapper mounts the inspector once mounted, follows another perk, and removes it on unmount", async () => {
  const first = createObservedPerk();
  const second = createObservedPerk();
  const current = shallowRef(first.perk);
  const root = document.body.appendChild(document.createElement("div"));

  const app = createApp({
    render: () => h(PerkDevtools, { perk: current.value }),
  });

  app.mount(root);

  const host = root.querySelector("[data-perk-devtools]");

  expect(
    host?.firstElementChild?.shadowRoot?.querySelector(
      "[aria-label='Perk devtools']",
    ),
  ).not.toBeNull();
  expect(first.live.count).toBe(1);

  current.value = second.perk;
  await nextTick();
  expect(first.live.count).toBe(0);
  expect(second.live.count).toBe(1);

  app.unmount();
  expect(second.live.count).toBe(0);
  expect(host?.childElementCount).toBe(0);
  expect(first.mock.sessions).toEqual([]);
});

test("server rendering emits only the host element and observes nothing", async () => {
  const { mock, perk, live } = createObservedPerk();

  const html = await renderToString(
    createSSRApp({ render: () => h(PerkDevtools, { perk }) }),
  );

  expect(html).toMatch(/^<div data-perk-devtools(="")?><\/div>$/);
  expect(live.count).toBe(0);
  expect(mock.sessions).toEqual([]);
});
