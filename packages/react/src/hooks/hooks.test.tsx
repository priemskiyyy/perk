import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockAdapterOptions } from "@priemskiyyy/perk/mock";
import {
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { StrictMode } from "react";
import type { PropsWithChildren } from "react";
import { afterEach, expect, test, vi } from "vitest";

import { PerkProvider } from "src/context/PerkProvider";
import { useEntitlement } from "src/hooks/useEntitlement";
import { useEntitlementStatus } from "src/hooks/useEntitlementStatus";
import { useLimit } from "src/hooks/useLimit";
import { useNativeEntitlement } from "src/hooks/useNativeEntitlement";
import { usePerk } from "src/hooks/usePerk";
import { usePerkStatus } from "src/hooks/usePerkStatus";

afterEach(cleanup);

const create = (options: MockAdapterOptions = {}) => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    limits: { widgets: 5, seats: "unlimited" },
    ...options,
  });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: {
      premium: entitlement(),
      exports: entitlement(),
      widgets: limit(),
      seats: limit(),
    },
  });

  const wrapper = ({ children }: PropsWithChildren) => (
    <PerkProvider perk={perk}>{children}</PerkProvider>
  );

  return { mock, perk, wrapper };
};

test("a hook that takes a name fails outside a provider, with a message that says what to do", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  expect(() => renderHook(() => useEntitlement("premium"))).toThrow(
    expect.objectContaining({
      name: "PerkError",
      code: "INVALID_CONFIGURATION",
      message:
        "Perk hooks that take a name must be used within a PerkProvider. Pass the handle instead to use them without one.",
    }),
  );
  expect(() => renderHook(() => useLimit("widgets"))).toThrow(
    expect.objectContaining({ code: "INVALID_CONFIGURATION" }),
  );
  expect(() => renderHook(() => usePerk())).toThrow(
    expect.objectContaining({ code: "INVALID_CONFIGURATION" }),
  );
});

test("a handle needs no provider, and reads unknown until a snapshot is accepted", async () => {
  const { perk } = create();

  const { result } = renderHook(() =>
    useEntitlement(perk.entitlement("premium")),
  );

  expect(result.current).toBe("unknown");

  await act(() => perk.start());
  expect(result.current).toBe("granted");
});

test("access renders again when it changes, and not when a refresh starts or ends", async () => {
  const { mock, perk } = create({ manual: { reads: true } });

  const renders = vi.fn();

  const Premium = () => {
    const access = useEntitlement(perk.entitlement("premium"));

    renders(access);

    return <span>{access}</span>;
  };

  render(<Premium />);

  const started = perk.start();

  await act(async () => {
    mock.reads[0]?.resolve();
    await started;
  });
  expect(screen.getByText("granted")).toBeDefined();
  expect(renders.mock.calls).toEqual([["unknown"], ["granted"]]);

  const refreshed = perk.refresh();

  await act(async () => {
    mock.reads[1]?.resolve();
    await refreshed;
  });
  expect(renders).toHaveBeenCalledTimes(2);

  mock.entitlements.set("premium", "denied");
  mock.update();
  await act(async () => {
    mock.reads[2]?.resolve();
  });
  expect(screen.getByText("denied")).toBeDefined();
  expect(renders).toHaveBeenCalledTimes(3);
});

test("a limit reads unknown, then its amount, and renders again only when the amount changes", async () => {
  const { mock, perk } = create();
  const renders = vi.fn();

  renderHook(() => {
    renders(useLimit(perk.limit("widgets")));
  });

  await act(() => perk.start());
  await act(() => perk.refresh());
  expect(renders.mock.calls).toEqual([["unknown"], [5]]);

  mock.limits.set("widgets", "unlimited");
  await act(() => perk.refresh());
  mock.entitlements.set("widgets", "denied");
  await act(() => perk.refresh());
  expect(renders.mock.calls).toEqual([["unknown"], [5], ["unlimited"], [0]]);
});

test("the status renders again while a refresh runs", async () => {
  const { mock, perk } = create({ manual: { reads: true } });

  const { result } = renderHook(() =>
    useEntitlementStatus(perk.entitlement("premium")),
  );

  expect(result.current).toEqual({ state: "idle" });

  let started = Promise.resolve();

  act(() => {
    started = perk.start();
  });
  expect(result.current).toEqual({ state: "loading", operation: "start" });
  await act(async () => {
    mock.reads[0]?.resolve();
    await started;
  });
  expect(result.current).toMatchObject({ state: "ready", refreshing: false });

  act(() => {
    perk.refresh().catch(() => {});
  });
  expect(result.current).toMatchObject({ state: "ready", refreshing: true });
});

test("names resolve through the nearest provider, for access, status and native records", async () => {
  const outer = create({ entitlements: { premium: "denied" } });
  const inner = create();

  const wrapper = ({ children }: PropsWithChildren) => (
    <PerkProvider perk={outer.perk}>
      <PerkProvider perk={inner.perk}>{children}</PerkProvider>
    </PerkProvider>
  );

  const { result } = renderHook(
    () => ({
      perk: usePerk(),
      access: useEntitlement("premium"),
      status: usePerkStatus(),
      native: useNativeEntitlement("premium"),
      seats: useLimit("seats"),
    }),
    { wrapper },
  );

  await act(() => Promise.all([outer.perk.start(), inner.perk.start()]));

  expect(result.current.perk).toBe(inner.perk);
  expect(result.current.access).toBe("granted");
  expect(result.current.seats).toBe("unlimited");
  expect(result.current.status).toMatchObject({ state: "ready" });
  expect(result.current.native).toEqual({ key: "premium", access: "granted" });
});

test("an undeclared name throws the Perk's own configuration error", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});

  const { wrapper } = create();

  expect(() => renderHook(() => useEntitlement("gold"), { wrapper })).toThrow(
    'Perk has no entitlement named "gold".',
  );
  expect(() => renderHook(() => useLimit("premium"), { wrapper })).toThrow(
    '"premium" is an entitlement, and no limit: perk.entitlement("premium"), or useEntitlement("premium").',
  );
});

test("mounting the provider and every hook, in Strict Mode, starts nothing and opens nothing", () => {
  const { mock, perk } = create();

  const View = () => {
    useEntitlement("premium");
    useEntitlementStatus("premium");
    useNativeEntitlement("premium");
    useLimit("widgets");
    usePerkStatus();

    return null;
  };

  const { unmount } = render(
    <StrictMode>
      <PerkProvider perk={perk}>
        <View />
      </PerkProvider>
    </StrictMode>,
  );

  unmount();
  expect(mock.sessions).toEqual([]);
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "idle" });
});

test("unmounting releases every subscription the hooks made", async () => {
  const { mock, perk, wrapper } = create();

  const { unmount } = renderHook(
    () => [useEntitlement("premium"), useLimit("widgets"), usePerkStatus()],
    { wrapper },
  );

  unmount();

  const listener = vi.fn();

  perk.entitlement("premium").subscribe(listener);
  perk.limit("widgets").subscribe(listener);
  await perk.start();

  expect(listener).toHaveBeenCalledTimes(2);
  expect(mock.sessions).toHaveLength(1);
});
