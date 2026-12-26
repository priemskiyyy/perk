import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { TRIAL_DURATION } from "examples/shared/lumen/constants/runtime";
import type { LumenRuntime } from "examples/shared/lumen/types/LumenRuntime";
import type { TextStorage } from "examples/shared/lumen/types/TextStorage";
import { startLumen } from "examples/shared/lumen/utils/startLumen";
import { Application } from "src/Application";

class IntersectionObserverStub {
  observe() {}

  disconnect() {}
}

const runtimes: LumenRuntime[] = [];

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

afterEach(() => {
  cleanup();

  for (const runtime of runtimes.splice(0)) {
    runtime.dispose();
  }

  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const createStorage = (): TextStorage => {
  let kept: string | null = null;

  return {
    read: () => kept,
    write: (text) => {
      kept = text;
    },
  };
};

const renderApplication = (
  kept = { session: createStorage(), memory: createStorage() },
) => {
  const lumen = startLumen({ latency: 0, kept });

  runtimes.push(lumen.runtime);

  const view = render(<Application {...lumen} />);

  return { ...lumen, view };
};

const press = (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
};

const readAccess = (label: string) =>
  within(screen.getByRole("list", { name: "Entitlements" })).getByRole(
    "listitem",
    { name: label },
  ).textContent;

const readStatus = () =>
  screen.getByRole("region", { name: "Access" }).textContent;

const waitForAccess = (label: string, access: string) =>
  waitFor(() => {
    expect(readAccess(label)).toContain(access);
  });

test("Lumen opens signed in as Ada, with Lumen Pro and HD exports granted", async () => {
  renderApplication();

  expect(
    screen
      .getByRole("button", { name: "Ada Lovelace" })
      .getAttribute("aria-pressed"),
  ).toBe("true");
  await waitForAccess("Lumen Pro", "Granted");
  await waitForAccess("HD exports", "Granted");
  expect(screen.getByRole("button", { name: "Noir" })).toHaveProperty(
    "disabled",
    false,
  );
});

test("a switch reads as unknown, never denied, until Grace's own answer arrives", async () => {
  renderApplication();
  await waitForAccess("Lumen Pro", "Granted");

  press("Grace Hopper");

  expect(readAccess("Lumen Pro")).toContain("Unknown");
  expect(readAccess("HD exports")).toContain("Unknown");
  await waitForAccess("Lumen Pro", "Denied");
  expect(screen.getByRole("region", { name: "Upgrade" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Noir" })).toHaveProperty(
    "disabled",
    true,
  );
});

test("buying Lumen Pro unlocks it once your API says so", async () => {
  renderApplication();
  press("Grace Hopper");
  await waitForAccess("Lumen Pro", "Denied");

  press("Buy Lumen Pro");

  await waitForAccess("Lumen Pro", "Granted");
  expect(readAccess("Lumen Pro")).toContain("Purchase");
  expect(readAccess("HD exports")).toContain("Denied");
});

test("Grace has room for three albums, and Pro for as many as she likes", async () => {
  renderApplication();

  const albums = screen.getByRole("status", { name: "Albums" });

  await waitFor(() => {
    expect(albums.textContent).toBe("2 albums, as many as you like");
  });

  press("Grace Hopper");
  expect(albums.textContent).toBe("2 albums");
  await waitFor(() => {
    expect(albums.textContent).toBe("2 of 3 albums");
  });

  press("New album");
  expect(albums.textContent).toBe("3 of 3 albums");
  expect(screen.getByRole("button", { name: "New album" })).toHaveProperty(
    "disabled",
    true,
  );

  press("Buy Lumen Pro");
  await waitFor(() => {
    expect(albums.textContent).toBe("3 albums, as many as you like");
  });
});

test("a reload while your API is offline opens with the last answer, and says that it comes from a cache", async () => {
  const kept = { session: createStorage(), memory: createStorage() };
  const { runtime, view } = renderApplication(kept);

  await waitForAccess("Lumen Pro", "Granted");
  press("API offline");
  view.unmount();
  runtime.dispose();

  renderApplication(kept);
  await waitForAccess("Lumen Pro", "Granted");
  expect(screen.getByRole("status", { name: "Albums" }).textContent).toContain(
    "as many as you like",
  );

  const evidence = screen.getByRole("region", { name: "Evidence" });

  expect(evidence.textContent).toContain("cache");
  fireEvent.click(within(evidence).getByRole("button", { name: "Refresh" }));
  await waitFor(() => {
    expect(readStatus()).toContain("READ_FAILED");
  });
  expect(readAccess("Lumen Pro")).toContain("Granted");
});

test("three fast switches reach your API once: the first two are superseded", async () => {
  const { backend } = renderApplication();

  await waitForAccess("Lumen Pro", "Granted");
  backend.requests.clear();
  press("Switch three times fast");

  const switches = screen.getByRole("list", { name: "Switches" });

  await waitFor(() => {
    expect(within(switches).getByText("Completed")).toBeTruthy();
  });
  expect(within(switches).getAllByText("Superseded")).toHaveLength(2);
  expect(
    backend.requests
      .getSnapshot()
      .filter(
        ({ call, outcome }) => call.kind === "switch" && outcome === "accepted",
      ),
  ).toHaveLength(1);
});

test("a failed refresh keeps the access already shown", async () => {
  renderApplication();
  await waitForAccess("Lumen Pro", "Granted");

  press("API offline");
  fireEvent.click(
    within(screen.getByRole("region", { name: "Evidence" })).getByRole(
      "button",
      { name: "Refresh" },
    ),
  );

  await waitFor(() => {
    expect(readStatus()).toContain("READ_FAILED");
  });
  expect(readAccess("Lumen Pro")).toContain("Granted");
});

test("a session switched behind Perk's back turns access unknown at the next read", async () => {
  const { runtime } = renderApplication();

  await waitForAccess("Lumen Pro", "Granted");
  press("Switch behind Perk's back");
  act(() => {
    runtime.refresh();
  });

  await waitFor(() => {
    expect(readStatus()).toContain("IDENTITY_MISMATCH");
  });
  expect(readAccess("Lumen Pro")).toContain("Unknown");
});

test("a trial ends when Perk reads again at its expiry, not by a local timer", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  renderApplication();
  press("Grace Hopper");
  await waitForAccess("Lumen Pro", "Denied");

  fireEvent.click(
    within(screen.getByRole("region", { name: "Upgrade" })).getByRole(
      "button",
      { name: "Start a 20 s trial" },
    ),
  );
  await waitForAccess("Lumen Pro", "Granted");
  expect(readAccess("Lumen Pro")).toContain("Trial until");

  await act(async () => {
    await vi.advanceTimersByTimeAsync(TRIAL_DURATION);
  });

  await waitForAccess("Lumen Pro", "Denied");
});
