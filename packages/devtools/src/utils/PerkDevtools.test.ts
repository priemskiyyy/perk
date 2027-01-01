import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockAdapterOptions, MockSnapshot } from "@priemskiyyy/perk/mock";
import { afterEach, expect, test, vi } from "vitest";

import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { formatDateTime } from "src/utils/internal/formatDateTime";
import { PerkDevtools } from "src/utils/PerkDevtools";

const NOW = Date.UTC(2026, 8, 24, 12);

const schema = {
  premium: entitlement(),
  exports: entitlement({ key: "pro_exports" }),
};

const create = (options: MockAdapterOptions = {}) => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    ...options,
  });

  const perk = new Perk({ adapter: mock.adapter, schema, now: () => NOW });

  return { mock, perk };
};

const mount = (options: PerkDevtoolsOptions) => {
  const container = document.body.appendChild(document.createElement("div"));
  const devtools = new PerkDevtools(options);

  devtools.mount(container);

  const shadow = container.firstElementChild?.shadowRoot;

  if (shadow === null || shadow === undefined) {
    throw new Error("Expected the devtools shadow root.");
  }

  const query = <E extends Element>(selector: string, type: new () => E) => {
    const element = shadow.querySelector(selector);

    if (!(element instanceof type)) {
      throw new Error(`Expected ${selector}.`);
    }

    return element;
  };

  const readTexts = (selector: string) =>
    [...shadow.querySelectorAll(selector)].map(
      (element) => element.textContent,
    );

  const open = () => query(".launcher", HTMLButtonElement).click();

  return { container, devtools, shadow, query, readTexts, open };
};

const getButton = (root: ParentNode, label: string) => {
  const button = [...root.querySelectorAll("button")].find(
    (candidate) => candidate.textContent === label,
  );

  if (button === undefined) {
    throw new Error(`Expected the ${label} button.`);
  }

  return button;
};

afterEach(() => {
  document.body.replaceChildren();
  window.localStorage.clear();
});

test("shows every entitlement's access and the status as the Perk publishes them", async () => {
  const { perk } = create();
  const { container, devtools, query, readTexts, open } = mount({ perk });

  open();
  expect(readTexts(".entitlement-name")).toEqual(["premium", "exports"]);
  expect(readTexts(".entitlement-key")).toEqual(["premium", "pro_exports"]);
  expect(readTexts(".entitlement .access")).toEqual(["unknown", "unknown"]);
  expect(query(".status", HTMLElement).dataset["state"]).toBe("idle");
  expect(query(".status-note", HTMLElement).hidden).toBe(false);
  expect(query(".status-note", HTMLElement).textContent).toBe(
    "Not started. Everything is unknown until perk.start().",
  );
  expect(query(".header .pill", HTMLElement).textContent).toBe("mock");

  await perk.start();
  expect(readTexts(".entitlement .access")).toEqual(["granted", "denied"]);
  expect(query(".status", HTMLElement).dataset["state"]).toBe("ready");
  expect(query(".status-note", HTMLElement).hidden).toBe(true);

  devtools.unmount();
  expect(container.childElementCount).toBe(0);
  perk.dispose();
});

test("mounting, opening and closing start nothing, and unmount leaves no subscription behind", () => {
  const { mock, perk } = create();
  const live = { count: 0 };
  const { subscribe } = perk.diagnostics;

  vi.spyOn(perk.diagnostics, "subscribe").mockImplementation((listener) => {
    const stop = subscribe(listener);

    live.count += 1;

    return () => {
      live.count -= 1;
      stop();
    };
  });

  const { devtools, query, open } = mount({ perk });

  open();
  query(".close", HTMLButtonElement).click();
  expect(mock.sessions).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
  expect(live.count).toBe(1);

  devtools.unmount();
  devtools.unmount();
  expect(live.count).toBe(0);
  expect(perk.status.get()).toEqual({ state: "idle" });
});

test("the launcher opens the panel, Escape closes it and gives focus back, and the choice survives a remount", () => {
  const { perk } = create();
  const first = mount({ perk });
  const launcher = first.query(".launcher", HTMLButtonElement);
  const panel = first.query(".panel", HTMLElement);

  expect(panel.hidden).toBe(true);
  launcher.click();
  expect(panel.hidden).toBe(false);
  expect(launcher.hidden).toBe(true);
  expect(first.shadow.activeElement).toBe(
    first.query(".close", HTMLButtonElement),
  );

  panel.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  expect(panel.hidden).toBe(true);
  expect(first.shadow.activeElement).toBe(launcher);

  launcher.click();
  first.devtools.unmount();

  const second = mount({ perk });

  expect(second.query(".panel", HTMLElement).hidden).toBe(false);
  second.devtools.unmount();
});

test("the timeline records status, subject and access changes on the injected clock, until it is paused", async () => {
  const { perk } = create();
  const { devtools, shadow, readTexts, open } = mount({ perk, now: () => NOW });

  open();
  getButton(shadow, "Timeline").click();
  await perk.start();

  expect(readTexts(".event-text")).toEqual([
    "exports unknown → denied",
    "premium unknown → granted",
    "subject anonymous",
    "status ready",
    "status loading · start",
  ]);
  expect(
    [...shadow.querySelectorAll(".event time")].map((time) =>
      time.getAttribute("datetime"),
    ),
  ).toEqual(Array(5).fill(new Date(NOW).toISOString()));

  getButton(shadow, "Pause").click();
  await perk.refresh();
  expect(shadow.querySelectorAll(".event")).toHaveLength(5);

  getButton(shadow, "Clear").click();
  expect(shadow.querySelectorAll(".event")).toHaveLength(0);
  devtools.unmount();
  perk.dispose();
});

test("the timeline keeps the latest hundred events", async () => {
  const { perk } = create();
  const { devtools, shadow, query, open } = mount({ perk });

  open();
  getButton(shadow, "Timeline").click();
  await perk.start();

  for (let index = 0; index < 60; index += 1) {
    await perk.refresh();
  }

  expect(shadow.querySelectorAll(".event")).toHaveLength(100);
  expect(query(".total", HTMLElement).textContent).toBe("100 events");
  devtools.unmount();
  perk.dispose();
});

test("a closed panel renders nothing until it opens, and then catches up", async () => {
  const { perk } = create();
  const { devtools, shadow, query, readTexts, open } = mount({ perk });

  await perk.start();
  expect(readTexts(".entitlement .access")).toEqual(["", ""]);
  expect(shadow.querySelectorAll(".event")).toHaveLength(0);
  expect(query(".launcher", HTMLElement).dataset["state"]).toBe("ready");

  open();
  expect(readTexts(".entitlement .access")).toEqual(["granted", "denied"]);

  getButton(shadow, "Timeline").click();

  const recorded = shadow.querySelectorAll(".event").length;

  expect(recorded).toBeGreaterThan(0);
  expect(query(".total", HTMLElement).textContent).toBe(`${recorded} events`);
  devtools.unmount();
  perk.dispose();
});

test("the overview shows the subject kind, the evidence and the next recheck, and never the user id", async () => {
  const { perk } = create({
    identity: { id: "user_1", key: "user_1" },
    recheckAt: { premium: NOW + 60_000 },
    evidence: {
      source: "network",
      issuedAt: NOW - 1_000,
      revalidatedAt: NOW,
      integrity: "verified",
    },
  });

  const { devtools, shadow, open } = mount({ perk });

  await perk.start();
  open();

  const facts = Object.fromEntries(
    [...shadow.querySelectorAll(".overview dt")].map((term) => [
      term.textContent,
      term.nextElementSibling?.textContent,
    ]),
  );

  expect(facts).toEqual({
    Subject: "identified",
    Source: "network",
    Integrity: "verified",
    Observed: formatDateTime(NOW),
    Issued: formatDateTime(NOW - 1_000),
    Revalidated: formatDateTime(NOW),
    "Next recheck": formatDateTime(NOW + 65_000),
  });
  expect(shadow.textContent).not.toContain("user_1");
  devtools.unmount();
  perk.dispose();
});

test("refresh asks the Perk for one refresh, and a failure shows as the status, code and message", async () => {
  const { mock, perk } = create({ manual: { reads: true } });
  const { devtools, shadow, query, open } = mount({ perk });

  open();

  const refresh = getButton(shadow, "Refresh");

  expect(refresh.disabled).toBe(true);

  const started = perk.start();

  mock.reads[0]?.resolve();
  await started;
  expect(refresh.disabled).toBe(false);

  refresh.click();
  expect(mock.reads.map((read) => read.request.mode)).toEqual([
    "normal",
    "refresh",
  ]);

  mock.reads[1]?.reject(new Error("offline"));
  await vi.waitFor(() =>
    expect(query(".status", HTMLElement).dataset["state"]).toBe("error"),
  );
  expect(query(".status-error", HTMLElement).textContent).toBe(
    "READ_FAILED · The mock adapter could not read entitlements.",
  );
  expect(query(".status-error", HTMLElement).hidden).toBe(false);
  devtools.unmount();
  perk.dispose();
});

test("a refresh the Perk refuses leaves no unhandled rejection", async () => {
  const perk = new Perk({
    adapter: {
      name: "broken",
      open: () => {
        throw new Error("The SDK is not configured.");
      },
    },
    schema,
  });

  const { devtools, shadow, open } = mount({ perk });

  await expect(perk.start()).rejects.toMatchObject({ code: "OPEN_FAILED" });
  open();

  const refresh = getButton(shadow, "Refresh");

  expect(refresh.disabled).toBe(false);
  refresh.click();
  await expect(perk.refresh()).rejects.toMatchObject({ code: "NOT_STARTED" });
  devtools.unmount();
});

test("shows how many each limit allows beside the entitlements, and records every change of it", async () => {
  const mock = createMockAdapter({
    limits: { max_widgets: 5, seats: "unlimited" },
    recheckAt: { max_widgets: NOW + 60_000 },
  });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: {
      premium: entitlement(),
      widgets: limit({ key: "max_widgets" }),
      seats: limit(),
    },
    now: () => NOW,
  });

  const { devtools, shadow, query, readTexts, open } = mount({ perk });

  expect(readTexts(".launcher .pill")).toEqual([
    "1 entitlement",
    "2 limits",
    "3 unknown",
  ]);

  open();
  expect(readTexts(".limit .entitlement-name")).toEqual(["widgets", "seats"]);
  expect(readTexts(".limit .entitlement-key")).toEqual([
    "max_widgets",
    "seats",
  ]);
  expect(readTexts(".limit .access")).toEqual(["unknown", "unknown"]);

  await perk.start();
  expect(readTexts(".limit .access")).toEqual(["5", "unlimited"]);
  expect(readTexts(".limit .recheck")).toEqual([
    `recheck ${formatDateTime(NOW + 60_000)}`,
    "",
  ]);
  expect(query("[aria-label='widgets']", HTMLElement).dataset["access"]).toBe(
    "granted",
  );

  mock.entitlements.set("max_widgets", "denied");
  await perk.refresh();
  expect(readTexts(".limit .access")).toEqual(["0", "unlimited"]);
  expect(query("[aria-label='widgets']", HTMLElement).dataset["access"]).toBe(
    "denied",
  );

  const filter = query("input[type='search']", HTMLInputElement);

  filter.value = "max_";
  filter.dispatchEvent(new Event("input"));
  expect(query("[aria-label='widgets']", HTMLElement).hidden).toBe(false);
  expect(query("[aria-label='seats']", HTMLElement).hidden).toBe(true);
  expect(query("[aria-label='premium']", HTMLElement).hidden).toBe(true);

  getButton(shadow, "Timeline").click();
  expect(readTexts(".event[data-kind='AMOUNT'] .event-text")).toEqual([
    "widgets 5 → 0",
    "seats unknown → unlimited",
    "widgets unknown → 5",
  ]);
  devtools.unmount();
  perk.dispose();
});

test("a Perk without limits shows no empty list of them", () => {
  const { perk } = create();
  const { devtools, shadow, open } = mount({ perk });

  open();
  expect(shadow.querySelector("[aria-label='Limits']")).toBeNull();
  devtools.unmount();
});

test("the filter keeps the entitlements whose name or provider key matches", () => {
  const { perk } = create();
  const { devtools, shadow, query, open } = mount({ perk });

  open();

  const filter = query("input[type='search']", HTMLInputElement);

  filter.value = "PRO_EXP";
  filter.dispatchEvent(new Event("input"));

  expect(
    [...shadow.querySelectorAll(".entitlement")].map(
      (row) => row instanceof HTMLElement && row.hidden,
    ),
  ).toEqual([true, false]);
  devtools.unmount();
});

test("the provider's snapshot is shown only when native is on, and a snapshot JSON cannot hold still renders", async () => {
  const { mock, perk } = create({ manual: { reads: true } });
  const hidden = mount({ perk });

  hidden.open();
  expect(hidden.readTexts(".tabs > button")).toEqual([
    "Entitlements",
    "Timeline",
  ]);
  hidden.devtools.unmount();

  const shown = mount({ perk, native: true });

  shown.open();
  getButton(shown.shadow, "Native").click();
  expect(shown.query(".json", HTMLElement).hidden).toBe(true);

  const cyclic: MockSnapshot & { self?: unknown } = {
    ...mock.snapshot().native,
  };

  cyclic.self = cyclic;

  const started = perk.start();

  mock.reads[0]?.resolve({ ...mock.snapshot(), native: cyclic });
  await started;
  expect(shown.query(".json", HTMLElement).textContent).toContain(
    '"premium": "granted"',
  );
  expect(shown.query(".json", HTMLElement).textContent).toContain(
    '"self": "[Circular]"',
  );

  const locked = { ...mock.snapshot().native };

  Object.defineProperty(locked, "secret", {
    enumerable: true,
    get: () => {
      throw new Error("locked");
    },
  });

  const refreshed = perk.refresh();

  mock.reads[1]?.resolve({ ...mock.snapshot(), native: locked });
  await refreshed;
  expect(shown.query(".json", HTMLElement).textContent).toBe(
    "The snapshot cannot be shown as JSON: locked",
  );
  shown.devtools.unmount();
  perk.dispose();
});

test("the arrow keys resize the panel and docking keeps a size per edge", () => {
  const { perk } = create();
  const first = mount({ perk });
  const panel = first.query(".panel", HTMLElement);
  const resize = first.query(".resize", HTMLElement);
  const dock = first.query(".dock", HTMLButtonElement);

  expect(panel.dataset["position"]).toBe("BOTTOM");
  expect(panel.style.getPropertyValue("--panel-size")).toBe("360px");
  resize.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
  expect(panel.style.getPropertyValue("--panel-size")).toBe("384px");
  dock.click();
  expect(panel.dataset["position"]).toBe("RIGHT");
  expect(panel.style.getPropertyValue("--panel-size")).toBe("480px");
  resize.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
  expect(panel.style.getPropertyValue("--panel-size")).toBe("456px");
  first.devtools.unmount();

  const second = mount({ perk });

  expect(second.query(".panel", HTMLElement).dataset["position"]).toBe("RIGHT");
  expect(
    second.query(".panel", HTMLElement).style.getPropertyValue("--panel-size"),
  ).toBe("456px");
  second.devtools.unmount();
});
