import { afterEach, expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import { Perk } from "src/utils/Perk";
import {
  createPerk,
  flushMicrotasks,
  switchAt,
  readAt,
  readView,
  schema,
} from "src/utils/Perk.fixture";

afterEach(() => {
  vi.useRealTimers();
});

const createListeningAdapter = (
  { name, open }: EntitlementAdapter,
  onAbort: () => void,
): EntitlementAdapter => ({
  name,
  open: (request) => {
    const session = open(request);

    return {
      ...session,
      read: (options) => {
        options.signal.addEventListener("abort", onAbort);

        return session.read(options);
      },
      identity: (id, options) => {
        options.signal.addEventListener("abort", onAbort);

        return session.identity?.(id, options);
      },
    };
  },
});

test("dispose is synchronous and idempotent, and every pending promise rejects with DISPOSED", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const started = perk.start();

  perk.dispose();
  perk.dispose();

  await expect(started).rejects.toMatchObject({ code: "DISPOSED" });
  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(mock.sessions.map((session) => session.disposed)).toEqual([true]);
});

test("dispose rejects a pending switch and the refreshes queued behind it", async () => {
  const { mock, perk } = createPerk({ manual: { switches: true } });

  await perk.start();

  const switched = perk.identity("user_b");
  const refreshed = perk.refresh();

  perk.dispose();
  await expect(switched).rejects.toMatchObject({ code: "DISPOSED" });
  await expect(refreshed).rejects.toMatchObject({ code: "DISPOSED" });
  expect(switchAt(mock, 0).signal.aborted).toBe(true);
});

test("after dispose, access is unknown, native values are null and nothing settles into it", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const started = perk.start();

  readAt(mock, 0).resolve();
  await started;

  const refreshed = perk.refresh();
  const listener = vi.fn();

  perk.entitlement("premium").subscribe(listener);
  perk.dispose();
  expect(listener).toHaveBeenCalledOnce();
  await expect(refreshed).rejects.toMatchObject({ code: "DISPOSED" });

  readAt(mock, 1).resolve();
  await flushMicrotasks();

  expect(readView(perk)).toEqual({
    premium: "unknown",
    exports: "unknown",
    snapshot: null,
  });
  expect(perk.native.get()).toBeNull();
  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(listener).toHaveBeenCalledOnce();
});

test("a change reported after dispose does nothing, even one that bypasses the adapter's silence", async () => {
  const { mock, perk } = createPerk();

  await perk.start();
  perk.dispose();

  mock.update();
  mock.sessions[0]?.invalidate();
  await flushMicrotasks();
  expect(mock.reads).toHaveLength(1);
});

test("dispose never deconfigures the provider: it only releases the session", async () => {
  const { mock, perk } = createPerk({
    identity: { id: "user_a", key: "user_a" },
  });

  await perk.start();
  perk.dispose();

  expect(mock.identity).toEqual({ id: "user_a", key: "user_a" });
  expect(mock.switches).toEqual([]);
});

test("a session whose dispose throws cannot break dispose, and its error reaches the host", async () => {
  const reported: Array<() => void> = [];

  vi.spyOn(globalThis, "queueMicrotask").mockImplementation((task) => {
    reported.push(task);
  });

  const mock = createMockAdapter();
  const failure = new Error("listener already removed");

  const adapter: EntitlementAdapter = {
    name: "throwing",
    open: (request) => ({
      ...mock.adapter.open(request),
      dispose: () => {
        throw failure;
      },
    }),
  };

  const perk = new Perk({ adapter, schema });

  await perk.start();
  expect(() => perk.dispose()).not.toThrow();
  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(reported).toHaveLength(1);
  expect(reported[0]).toThrow(failure);
});

test("a read that never answers fails with TIMEOUT, frees the provider, and its late answer is ignored", async () => {
  vi.useFakeTimers();

  const { mock, perk } = createPerk(
    { entitlements: { premium: "granted" }, manual: { reads: true } },
    { timeout: 1_000 },
  );

  const started = perk.start();

  vi.advanceTimersByTime(1_000);
  await expect(started).rejects.toMatchObject({
    code: "TIMEOUT",
    message: "The mock adapter did not answer within 1000 ms.",
  });
  expect(readAt(mock, 0).request.signal.aborted).toBe(true);
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "TIMEOUT" },
  });

  const refreshed = perk.refresh();

  expect(mock.reads).toHaveLength(2);

  readAt(mock, 0).resolve({
    ...mock.snapshot(),
    identity: { id: null, key: "late" },
  });
  readAt(mock, 1).resolve();
  await refreshed;
  expect(perk.snapshot.get()?.identity).toEqual(mock.identity);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a switch that never answers fails with TIMEOUT and leaves access unknown", async () => {
  vi.useFakeTimers();

  const { perk } = createPerk(
    { entitlements: { premium: "granted" }, manual: { switches: true } },
    { timeout: 1_000 },
  );

  await perk.start();

  const switched = perk.identity("user_b");

  vi.advanceTimersByTime(1_000);
  await expect(switched).rejects.toMatchObject({ code: "TIMEOUT" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
});

test("a switch that outlives its deadline keeps the provider busy until it settles, so the next switch never overlaps it", async () => {
  vi.useFakeTimers();

  const { mock, perk } = createPerk(
    { entitlements: { premium: "granted" }, manual: { switches: true } },
    { timeout: 1_000 },
  );

  await perk.start();

  const slow = perk.identity("user_b");

  vi.advanceTimersByTime(1_000);
  await expect(slow).rejects.toMatchObject({ code: "TIMEOUT" });
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "TIMEOUT" },
  });

  const signedOut = perk.identity(null);

  expect(mock.switches).toHaveLength(1);
  switchAt(mock, 0).resolve();
  await flushMicrotasks();
  expect(mock.switches.map((change) => change.id)).toEqual(["user_b", null]);
  switchAt(mock, 1).resolve();
  await signedOut;
  expect(mock.identity.id).toBeNull();
});

test("an adapter that throws synchronously fails the operation, not the caller", async () => {
  const mock = createMockAdapter();
  const failure = new Error("native module missing");

  const adapter: EntitlementAdapter = {
    name: "synchronous",
    open: (request) => ({
      ...mock.adapter.open(request),
      read: () => {
        throw failure;
      },
      identity: () => {
        throw failure;
      },
    }),
  };

  const perk = new Perk({ adapter, schema });

  let started: Promise<void> | null = null;

  expect(() => {
    started = perk.start();
  }).not.toThrow();
  await expect(started).rejects.toMatchObject({
    code: "READ_FAILED",
    cause: failure,
  });
  await expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "IDENTITY_FAILED",
    cause: failure,
  });
});

test("a listener that refreshes during a commit is safe, and its read runs", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  const refreshes: Promise<void>[] = [];

  perk.entitlement("premium").subscribe(() => {
    if (refreshes.length > 0) {
      return;
    }

    refreshes.push(perk.refresh());
  });
  await perk.start();
  await Promise.all(refreshes);

  expect(mock.reads.map((read) => read.request.mode)).toEqual([
    "normal",
    "refresh",
  ]);
});

test("a listener that disposes during a commit stops everything cleanly", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  perk.entitlement("premium").subscribe(() => perk.dispose());
  await perk.start();
  await flushMicrotasks();

  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(mock.sessions[0]?.disposed).toBe(true);
});

test.each([
  ["identity", (perk: Perk<typeof schema>) => perk.identity(null)],
  ["refresh", (perk: Perk<typeof schema>) => perk.refresh()],
  ["start", (perk: Perk<typeof schema>) => perk.start()],
])(
  "%s behind a switch that never answers fails with TIMEOUT too, and nothing stays loading",
  async (_name, ask) => {
    vi.useFakeTimers();

    const { mock, perk } = createPerk(
      { entitlements: { premium: "granted" }, manual: { switches: true } },
      { timeout: 1_000 },
    );

    await perk.start();

    const late = expect(perk.identity("user_b")).rejects.toMatchObject({
      code: "TIMEOUT",
    });

    await vi.advanceTimersByTimeAsync(1_000);
    await late;

    const asked = ask(perk);

    expect(perk.status.get().state).toBe("loading");
    vi.advanceTimersByTime(999);
    expect(perk.status.get().state).toBe("loading");
    vi.advanceTimersByTime(1);
    await expect(asked).rejects.toMatchObject({ code: "TIMEOUT" });
    expect(perk.status.get()).toMatchObject({
      state: "error",
      error: { code: "TIMEOUT" },
    });
    expect(mock.switches).toHaveLength(1);

    switchAt(mock, 0).resolve();
    await flushMicrotasks();

    const retried = perk.identity("user_c");

    switchAt(mock, 1).resolve();
    await retried;
    expect(perk.entitlement("premium").get()).toBe("granted");
  },
);

test("a switch that times out aborts its signal, and a late answer tells no listener", async () => {
  vi.useFakeTimers();

  const { mock, perk } = createPerk(
    { manual: { switches: true } },
    { timeout: 1_000 },
  );

  await perk.start();

  const late = expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "TIMEOUT",
  });

  await vi.advanceTimersByTimeAsync(1_000);
  await late;
  expect(switchAt(mock, 0).signal.aborted).toBe(true);

  const status = perk.status.get();

  switchAt(mock, 0).resolve();
  await flushMicrotasks();
  expect(perk.status.get()).toBe(status);
});

test("a Perk that an adapter disposes when a read is over plans nothing any more", async () => {
  vi.useFakeTimers();

  const mock = createMockAdapter({
    manual: { reads: true },
    recheckAt: { premium: Date.now() + 5_000 },
  });

  const perk = new Perk({
    adapter: createListeningAdapter(mock.adapter, () => perk.dispose()),
    schema,
  });

  const ended = expect(perk.start()).rejects.toMatchObject({
    code: "DISPOSED",
  });

  readAt(mock, 0).resolve();
  await vi.advanceTimersByTimeAsync(20_000);
  await ended;

  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(mock.reads).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(0);
});

test.each<["read" | "switch"]>([["read"], ["switch"]])(
  "a switch that an adapter asks for when it hears that a %s is replaced goes on, and the one before is superseded",
  async (replaced) => {
    vi.useFakeTimers();

    const asked: Promise<void>[] = [];

    const mock = createMockAdapter({
      manual: { reads: true, switches: true },
    });

    const perk = new Perk({
      adapter: createListeningAdapter(mock.adapter, () => {
        if (asked.length === 0) {
          asked.push(perk.identity("carol"));
        }
      }),
      schema,
    });

    const before = perk.start(replaced === "read" ? {} : { identity: "ada" });

    const superseded = [before, perk.identity("bob")].map((promise) =>
      expect(promise).rejects.toMatchObject({ code: "SUPERSEDED" }),
    );

    for (let round = 0; round < 5; round += 1) {
      mock.reads.forEach((read) => read.resolve());
      mock.switches.forEach((change) => change.resolve());
      await vi.advanceTimersByTimeAsync(0);
    }

    await Promise.all(superseded);
    await expect(asked[0]).resolves.toBeUndefined();
    expect(mock.identity.id).toBe("carol");
  },
);

test("an adapter that asks for the user before while they are replaced gets them back", async () => {
  const asked: Promise<void>[] = [];
  let isListening = false;

  const mock = createMockAdapter();

  const perk = new Perk({
    adapter: createListeningAdapter(mock.adapter, () => {
      if (isListening) {
        isListening = false;
        asked.push(perk.identity("ada"));
      }
    }),
    schema,
  });

  await perk.start({ identity: "ada" });

  const refreshed = perk.refresh();

  isListening = true;

  const superseded = [refreshed, perk.identity("bob")].map((promise) =>
    expect(promise).rejects.toMatchObject({ code: "SUPERSEDED" }),
  );

  await expect(asked[0]).resolves.toBeUndefined();
  await flushMicrotasks();
  expect(mock.identity.id).toBe("ada");
  await Promise.all(superseded);
  expect(perk.status.get().state).toBe("ready");
});

test("an adapter that starts Perk while a user is replaced goes on to the new one", async () => {
  const asked: Promise<void>[] = [];
  let isListening = false;

  const mock = createMockAdapter({ manual: { reads: true } });

  const perk = new Perk({
    adapter: createListeningAdapter(mock.adapter, () => {
      if (isListening) {
        isListening = false;
        asked.push(perk.start());
      }
    }),
    schema,
  });

  const started = perk.start({ identity: "ada" });

  await flushMicrotasks();
  isListening = true;

  const superseded = [started, perk.identity("bob")].map((promise) =>
    expect(promise).rejects.toMatchObject({ code: "SUPERSEDED" }),
  );

  for (let round = 0; round < 5; round += 1) {
    mock.reads.forEach((read) => read.resolve());
    await flushMicrotasks();
  }

  await Promise.all(superseded);
  await expect(asked[0]).resolves.toBeUndefined();
  expect(mock.identity.id).toBe("bob");
});

test("a switch that an adapter asks for when the one before took too long has its own time", async () => {
  vi.useFakeTimers();

  const asked: Promise<void>[] = [];
  const mock = createMockAdapter({ manual: { switches: true } });

  const perk = new Perk({
    adapter: createListeningAdapter(mock.adapter, () => {
      if (mock.switches.length === 1 && asked.length === 0) {
        asked.push(perk.identity("carol"));
      }
    }),
    schema,
    timeout: 1_000,
  });

  await perk.start();

  const late = expect(perk.identity("bob")).rejects.toMatchObject({
    code: "TIMEOUT",
  });

  await vi.advanceTimersByTimeAsync(1_000);
  await late;
  switchAt(mock, 0).resolve();
  await vi.advanceTimersByTimeAsync(0);
  switchAt(mock, 1).resolve();
  await vi.advanceTimersByTimeAsync(0);

  await expect(asked[0]).resolves.toBeUndefined();
  expect(mock.identity.id).toBe("carol");
});

test("a deadline of the switch before does not fail the switch that waits for it", async () => {
  vi.useFakeTimers();

  const { mock, perk } = createPerk(
    { manual: { switches: true } },
    { timeout: 1_000 },
  );

  await perk.start();

  const superseded = expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "SUPERSEDED",
  });

  await vi.advanceTimersByTimeAsync(500);

  const latest = perk.identity("user_c");

  await vi.advanceTimersByTimeAsync(500);
  expect(perk.status.get().state).toBe("loading");
  switchAt(mock, 0).resolve();
  await flushMicrotasks();
  switchAt(mock, 1).resolve();
  await Promise.all([superseded, latest]);
  expect(mock.identity.id).toBe("user_c");
});

test("no timer keeps a process alive, and dispose leaves none behind", async () => {
  const { perk } = createPerk({
    recheckAt: { premium: Date.now() + 60_000 },
    manual: { switches: true },
  });

  const setTimer = vi.spyOn(globalThis, "setTimeout");

  await perk.start();

  const superseded = perk.identity("user_b");
  const disposed = perk.identity("user_c");

  const timers = setTimer.mock.results.map(({ value }) => value);

  expect(timers).toHaveLength(4);
  expect(timers.filter((timer) => timer.hasRef())).toEqual([]);
  perk.dispose();
  await expect(superseded).rejects.toMatchObject({ code: "SUPERSEDED" });
  await expect(disposed).rejects.toMatchObject({ code: "DISPOSED" });

  vi.useFakeTimers();

  const { perk: another } = createPerk({
    recheckAt: { premium: Date.now() + 60_000 },
    manual: { switches: true },
  });

  await another.start();
  expect(vi.getTimerCount()).toBe(1);

  const ended = Promise.allSettled([
    another.identity("user_b"),
    another.identity("user_c"),
  ]);

  expect(vi.getTimerCount()).toBe(2);
  another.dispose();
  expect(vi.getTimerCount()).toBe(0);
  expect((await ended).map(({ status }) => status)).toEqual([
    "rejected",
    "rejected",
  ]);
});

test("a promise that nobody waits for may fail, and is no unhandled rejection", async () => {
  const handleRejection = vi.fn();
  const { mock, perk } = createPerk({ manual: { reads: true } });

  process.on("unhandledRejection", handleRejection);
  perk.start();
  readAt(mock, 0).reject(new Error("offline"));
  await new Promise((resolve) => setTimeout(resolve, 5));
  process.off("unhandledRejection", handleRejection);
  expect(perk.status.get().state).toBe("error");
  expect(handleRejection).not.toHaveBeenCalled();
});

test("an adapter's open that disposes the Perk and throws leaves it disposed", async () => {
  const open = vi.fn(() => {
    perk.dispose();

    throw new Error("not configured");
  });

  const adapter: EntitlementAdapter = { name: "broken", open };
  const perk = new Perk({ adapter, schema });

  await expect(perk.start()).rejects.toMatchObject({ code: "OPEN_FAILED" });
  await expect(perk.start()).rejects.toMatchObject({ code: "DISPOSED" });
  expect(open).toHaveBeenCalledTimes(1);
  expect(perk.status.get().state).toBe("disposed");
});

test("every listener hears of the end, also when the first one disposes again", async () => {
  const { perk } = createPerk();
  const handleStatus = vi.fn();

  await perk.start();
  perk.status.subscribe(perk.dispose);
  perk.status.subscribe(handleStatus);
  perk.dispose();
  expect(handleStatus).toHaveBeenCalledTimes(1);
});

test("start joins a read that waits, and does not switch the provider again", async () => {
  vi.useFakeTimers();

  const { mock, perk } = createPerk(
    { manual: { switches: true } },
    { timeout: 1_000 },
  );

  await perk.start();

  const late = expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "TIMEOUT",
  });

  await vi.advanceTimersByTimeAsync(1_000);
  await late;

  const refreshed = perk.refresh();
  const started = perk.start();

  switchAt(mock, 0).resolve();
  await Promise.all([refreshed, started]);
  expect(mock.switches).toHaveLength(1);
});

test("a platform whose timers are numbers is fine, too", async () => {
  vi.stubGlobal("setTimeout", () => 1);

  const { perk } = createPerk({
    recheckAt: { premium: Date.now() + 60_000 },
  });

  await perk.start();
  vi.unstubAllGlobals();
  expect(perk.status.get().state).toBe("ready");
});
