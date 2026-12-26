import { createComponent, createRoot } from "solid-js";
import { renderToString } from "solid-js/web";
import { expect, test, vi } from "vitest";

import { PerkProvider } from "src/context/PerkProvider";
import { useObservableValue } from "src/primitives/internal/useObservableValue";
import { createPerk } from "src/primitives/primitives.fixture";
import { useEntitlement } from "src/primitives/useEntitlement";
import { useLimit } from "src/primitives/useLimit";
import { useNativeEntitlement } from "src/primitives/useNativeEntitlement";
import { usePerkStatus } from "src/primitives/usePerkStatus";
import type { RegisteredPerk } from "src/types/Register";

const View = () => {
  const access = useEntitlement("premium");
  const status = usePerkStatus();
  const native = useNativeEntitlement("premium");

  const amount = useLimit("widgets");

  return `${access()}/${status().state}/${native() === null}/${amount()}`;
};

const renderView = (perk: RegisteredPerk) =>
  renderToString(() =>
    createComponent(PerkProvider, {
      perk,
      get children() {
        return createComponent(View, {});
      },
    }),
  );

test("a server render reads unknown and idle, subscribes to nothing and opens nothing", () => {
  expect(typeof window).toBe("undefined");

  const { mock, perk } = createPerk();
  const subscribe = vi.spyOn(perk.status, "subscribe");

  expect(renderView(perk)).toContain("unknown/idle/true/unknown");
  expect(subscribe).not.toHaveBeenCalled();
  expect(mock.sessions).toEqual([]);
});

test("a Perk started on the server still renders unknown, so a client can hydrate it", async () => {
  const { perk } = createPerk();

  await perk.start();
  expect(renderView(perk)).toContain("unknown/idle/true/unknown");
});

test("on the server a primitive reads its initial value and never subscribes", () => {
  const subscribe = vi.fn(() => () => {});

  createRoot((dispose) => {
    expect(useObservableValue(() => ({ get: () => 7, subscribe }), 0)()).toBe(
      0,
    );
    dispose();
  });
  expect(subscribe).not.toHaveBeenCalled();
});
