import { cleanup, render } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, test } from "vitest";

import { PerkDevtools } from "src/react";
import { createObservedPerk } from "src/utils/PerkDevtools.fixture";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

test("Strict Mode mounts one inspector, another perk replaces it, and unmounting leaves no subscription behind", () => {
  const first = createObservedPerk();
  const second = createObservedPerk();

  const view = render(
    <StrictMode>
      <PerkDevtools perk={first.perk} />
    </StrictMode>,
  );

  const hosts = view.container.querySelectorAll("[data-perk-devtools]");

  expect(hosts).toHaveLength(1);
  expect(
    hosts[0]
      ?.querySelectorAll("div")[0]
      ?.shadowRoot?.querySelector("[aria-label='Perk devtools']"),
  ).not.toBeNull();
  expect(first.live.count).toBe(1);

  view.rerender(
    <StrictMode>
      <PerkDevtools perk={second.perk} />
    </StrictMode>,
  );
  expect(first.live.count).toBe(0);
  expect(second.live.count).toBe(1);

  view.unmount();
  expect(second.live.count).toBe(0);
  expect(first.mock.sessions).toEqual([]);
  expect(second.mock.sessions).toEqual([]);
});

test("on the server the wrapper renders only its empty host and observes nothing", () => {
  const { mock, perk, live } = createObservedPerk();

  expect(renderToString(<PerkDevtools perk={perk} />)).toBe(
    '<div data-perk-devtools=""></div>',
  );
  expect(live.count).toBe(0);
  expect(mock.sessions).toEqual([]);
});
