import { afterEach, expect, test, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "vue/server-renderer";

import { createPerk } from "src/composables/composables.fixture";
import { useEntitlement } from "src/composables/useEntitlement";
import { useLimit } from "src/composables/useLimit";
import { useNativeEntitlement } from "src/composables/useNativeEntitlement";
import { usePerkStatus } from "src/composables/usePerkStatus";
import { PerkProvider } from "src/context/PerkProvider";
import type { RegisteredPerk } from "src/types/Register";

afterEach(() => {
  document.body.replaceChildren();
});

const View = {
  setup() {
    const access = useEntitlement("premium");
    const status = usePerkStatus();
    const native = useNativeEntitlement("premium");
    const widgets = useLimit("widgets");

    return () =>
      h(
        "span",
        `${access.value}/${status.value.state}/${native.value === null}/${widgets.value}`,
      );
  },
};

const createView = (perk: RegisteredPerk) =>
  createSSRApp(() => h(PerkProvider, { perk }, () => h(View)));

test("a server render reads unknown and idle, subscribes to nothing and opens nothing", async () => {
  const { mock, perk } = createPerk();
  const subscribe = vi.spyOn(perk.status, "subscribe");

  expect(await renderToString(createView(perk))).toContain(
    "<span>unknown/idle/true/unknown</span>",
  );
  expect(subscribe).not.toHaveBeenCalled();
  expect(mock.sessions).toEqual([]);
});

test("a Perk started on the server still renders unknown, so a client can hydrate it", async () => {
  const { perk } = createPerk();

  await perk.start();
  expect(await renderToString(createView(perk))).toContain(
    "<span>unknown/idle/true/unknown</span>",
  );
});

test("a started client hydrates the server markup without a mismatch, then shows its own state", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const { perk } = createPerk();
  const container = document.body.appendChild(document.createElement("div"));

  container.innerHTML = await renderToString(createView(perk));
  await perk.start();

  const app = createView(perk);

  app.mount(container);
  await nextTick();

  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  expect(container.textContent).toBe("granted/ready/false/5");
  app.unmount();
});
