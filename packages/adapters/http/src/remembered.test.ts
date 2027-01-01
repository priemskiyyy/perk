import type { AdapterEvidence } from "@priemskiyyy/perk";
import { entitlement, limit, Perk, PerkError } from "@priemskiyyy/perk";
import { expect, onTestFinished, test, vi } from "vitest";

import { http } from "src/http";
import { remembered } from "src/remembered";
import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpRequest } from "src/types/HttpRequest";
import type { HttpSnapshot } from "src/types/HttpSnapshot";

const DAY = 86_400_000;

type Backend = {
  user: string;
  answer: Record<string, HttpEntitlement>;
  failure: Error | null;
  delay: number;
};

const schema = { premium: entitlement(), widgets: limit() };

const goOffline = (backend: Backend) => {
  backend.failure = new Error("no internet");
};

const useSlowTime = () => {
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
  });
};

const waitFor = async (delay: number) => {
  await new Promise<void>((resolve) => {
    if (delay !== Number.POSITIVE_INFINITY) {
      setTimeout(resolve, delay);
    }
  });
};

const createDevice = (answer: Record<string, HttpEntitlement>) => {
  const backend: Backend = { user: "ada", answer, failure: null, delay: 0 };
  const device = { text: "", time: 0 };

  const storage = {
    read: () => (device.text === "" ? null : device.text),
    write: (text: string) => {
      device.text = text;
    },
  };

  const request = async (): Promise<HttpSnapshot<HttpEntitlement>> => {
    if (backend.delay > 0) {
      await waitFor(backend.delay);
    }

    if (backend.failure !== null) {
      throw backend.failure;
    }

    return {
      identity: { id: backend.user, key: backend.user },
      entitlements: backend.answer,
    };
  };

  const createPerk = () =>
    new Perk({
      adapter: http({
        request: remembered({ request, storage, now: () => device.time }),
        identify: (id) => {
          backend.user = id ?? "guest";
        },
      }),
      schema,
      now: () => device.time,
    });

  const comeBackOffline = async (time: number) => {
    const first = createPerk();

    await first.start();
    first.dispose();
    goOffline(backend);
    device.time = time;

    return createPerk();
  };

  return { backend, device, storage, request, createPerk, comeBackOffline };
};

test("a start without internet has the last answer, and says that it comes from a cache", async () => {
  const { comeBackOffline } = createDevice({
    premium: { access: "granted", until: 10 * DAY },
    widgets: { access: "granted", limit: 5, until: 10 * DAY },
  });

  const second = await comeBackOffline(9 * DAY);

  await second.start();
  expect(second.entitlement("premium").get()).toBe("granted");
  expect(second.limit("widgets").get()).toBe(5);
  expect(second.status.get()).toMatchObject({
    state: "ready",
    evidence: { source: "cache", revalidatedAt: null },
  });
  second.dispose();
});

test("a request that hangs gives way to the last answer before Perk gives up", async () => {
  const { backend, comeBackOffline } = createDevice({
    premium: { access: "granted", until: 10 * DAY },
  });

  const second = await comeBackOffline(DAY);

  useSlowTime();
  backend.delay = Number.POSITIVE_INFINITY;

  const start = second.start();

  await vi.advanceTimersByTimeAsync(7_999);
  expect(second.entitlement("premium").get()).toBe("unknown");
  await vi.advanceTimersByTimeAsync(1);
  await start;
  expect(second.entitlement("premium").get()).toBe("granted");
  expect(second.status.get()).toMatchObject({ evidence: { source: "cache" } });
  second.dispose();
});

test("without a last answer, a slow one is still waited for", async () => {
  const { backend, createPerk } = createDevice({
    premium: { access: "granted" },
  });

  const perk = createPerk();

  useSlowTime();
  backend.delay = 9_000;

  const start = perk.start();

  await vi.advanceTimersByTimeAsync(9_000);
  await start;
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.status.get()).toMatchObject({ evidence: { source: "unknown" } });
  perk.dispose();
});

test("storage that hangs while it is read does not hold a slow answer up", async () => {
  const { backend, request, storage } = createDevice({
    premium: { access: "granted" },
  });

  const perk = new Perk({
    adapter: http({
      request: remembered({
        request,
        storage: { ...storage, read: () => new Promise(() => {}) },
      }),
    }),
    schema: { premium: entitlement() },
  });

  useSlowTime();
  backend.delay = 9_000;

  const start = perk.start();

  await vi.advanceTimersByTimeAsync(9_000);
  await start;
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();
});

test("a refresh that hangs is no answer from memory", async () => {
  const { backend, createPerk } = createDevice({
    premium: { access: "granted" },
  });

  const perk = createPerk();

  await perk.start();
  useSlowTime();
  backend.delay = Number.POSITIVE_INFINITY;

  const refresh = expect(perk.refresh()).rejects.toMatchObject({
    code: "TIMEOUT",
  });

  await vi.advanceTimersByTimeAsync(10_000);
  await refresh;
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();
});

test("what ended in the meantime is unknown, and what was denied stays denied", async () => {
  const { comeBackOffline } = createDevice({
    premium: { access: "granted", until: 10 * DAY },
    widgets: { access: "denied" },
  });

  const second = await comeBackOffline(10 * DAY);

  await second.start();
  expect(second.entitlement("premium").get()).toBe("unknown");
  expect(second.limit("widgets").get()).toBe(0);
  second.dispose();
});

test("a remembered answer is read again at its end, so nobody stays in while the application is open", async () => {
  const { backend, request, storage } = createDevice({
    premium: { access: "granted", recheckAt: DAY, until: 10 * DAY },
  });

  const read = remembered({ request, storage, now: () => 2 * DAY });
  const { signal } = new AbortController();

  await read({ keys: ["premium"], mode: "normal", signal });
  goOffline(backend);

  const { entitlements } = await read({
    keys: ["premium"],
    mode: "normal",
    signal,
  });

  expect(entitlements.premium?.recheckAt).toBe(10 * DAY);
});

test("the end comes while the application is open and without internet, and Perk notices by itself", async () => {
  useSlowTime();
  vi.setSystemTime(0);

  const { backend, request, storage } = createDevice({
    premium: { access: "granted", recheckAt: DAY, until: 10 * DAY },
  });

  const perk = new Perk({
    adapter: http({ request: remembered({ request, storage }) }),
    schema: { premium: entitlement() },
  });

  const wait = async (time: number) => {
    vi.advanceTimersByTime(time);

    for (let index = 0; index < 30; index += 1) {
      await Promise.resolve();
    }
  };

  await perk.start();
  goOffline(backend);
  await wait(DAY + 5_001);
  expect(perk.entitlement("premium").get()).toBe("granted");
  await wait(9 * DAY);
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("the end comes while every request hangs, and nobody stays in for that", async () => {
  useSlowTime();
  vi.setSystemTime(0);

  const { backend, request, storage } = createDevice({
    premium: { access: "granted", until: DAY, recheckAt: DAY },
  });

  const perk = new Perk({
    adapter: http({ request: remembered({ request, storage }) }),
    schema: { premium: entitlement() },
  });

  await perk.start();
  backend.delay = Number.POSITIVE_INFINITY;
  await vi.advanceTimersByTimeAsync(DAY - 1);
  expect(perk.entitlement("premium").get()).toBe("granted");
  await vi.advanceTimersByTimeAsync(5_000 + 8_001);
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("patience is yours to choose", async () => {
  const { backend, request, storage } = createDevice({
    premium: { access: "granted" },
  });

  const read = remembered({ request, storage, patience: 1_000 });
  const { signal } = new AbortController();
  const asked: HttpRequest = { keys: ["premium"], mode: "normal", signal };

  await read(asked);
  useSlowTime();
  backend.delay = 2_000;

  const answer = read(asked);

  await vi.advanceTimersByTimeAsync(1_000);
  expect((await answer).evidence?.source).toBe("cache");
});

test("patience without an end waits for the answer, and one in time leaves no timer behind", async () => {
  useSlowTime();

  const { backend, request, storage } = createDevice({
    premium: { access: "granted" },
  });

  const read = remembered({
    request,
    storage,
    patience: Number.POSITIVE_INFINITY,
  });

  const { signal } = new AbortController();
  const asked: HttpRequest = { keys: ["premium"], mode: "normal", signal };

  await read(asked);
  expect(vi.getTimerCount()).toBe(0);
  backend.delay = DAY;

  const answer = read(asked);

  await vi.advanceTimersByTimeAsync(DAY);
  expect((await answer).evidence).toBeUndefined();
});

test("without an until, the recheck hint is the end", async () => {
  const { backend, device, request, storage } = createDevice({
    premium: { access: "granted", recheckAt: DAY },
  });

  const read = remembered({ request, storage, now: () => device.time });
  const { signal } = new AbortController();

  await read({ keys: ["premium"], mode: "normal", signal });
  goOffline(backend);
  device.time = 2 * DAY;

  const { entitlements } = await read({
    keys: ["premium"],
    mode: "normal",
    signal,
  });

  expect(entitlements.premium?.access).toBe("unknown");
});

test("an entitlement that a newer version of the application asks for is unknown, not denied", async () => {
  const { backend, request, storage } = createDevice({});
  const read = remembered({ request, storage });
  const { signal } = new AbortController();

  await read({ keys: ["premium"], mode: "normal", signal });
  goOffline(backend);

  const { entitlements } = await read({
    keys: ["premium", "exports"],
    mode: "normal",
    signal,
  });

  expect(entitlements).toEqual({
    exports: { access: "unknown", recheckAt: null },
  });
});

test("a refresh without internet rejects, and access stays", async () => {
  const { backend, createPerk } = createDevice({
    premium: { access: "granted", until: 10 * DAY },
  });

  const perk = createPerk();

  await perk.start();
  goOffline(backend);
  await expect(perk.refresh()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();
});

test("a PerkError is an answer, so memory does not hide it", async () => {
  const { backend, createPerk } = createDevice({
    premium: { access: "granted" },
  });

  const first = createPerk();

  await first.start();
  first.dispose();
  backend.failure = new PerkError({
    code: "READ_FAILED",
    message: "The session ended.",
  });

  const second = createPerk();

  await expect(second.start()).rejects.toThrow("The session ended.");
  expect(second.entitlement("premium").get()).toBe("unknown");
  second.dispose();
});

test("another user on the same phone does not get the last one's answer", async () => {
  const { backend, createPerk } = createDevice({
    premium: { access: "granted" },
  });

  const perk = createPerk();

  await perk.start();
  goOffline(backend);
  await expect(perk.identity("bob")).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("an answer older than the longest time does not count, also when it has no end", async () => {
  const { comeBackOffline } = createDevice({
    premium: { access: "granted" },
  });

  const second = await comeBackOffline(31 * DAY);

  await expect(second.start()).rejects.toThrow();
  expect(second.entitlement("premium").get()).toBe("unknown");
  second.dispose();
});

test("storage that is broken never breaks a good answer, and never replaces the real error", async () => {
  const { backend, request } = createDevice({ premium: { access: "granted" } });
  const { signal } = new AbortController();
  const asked: HttpRequest = { keys: ["premium"], mode: "normal", signal };

  const read = remembered({
    request,
    storage: {
      read: () => "{ half",
      write: () => {
        throw new Error("the disk is full");
      },
    },
  });

  expect((await read(asked)).entitlements.premium?.access).toBe("granted");
  goOffline(backend);
  await expect(read(asked)).rejects.toThrow("no internet");
});

test("what Perk says is in the storage already, so a task in the background may end then", async () => {
  useSlowTime();

  const { device, storage, request } = createDevice({
    premium: { access: "granted" },
  });

  const write = async (text: string) => {
    await waitFor(50);
    storage.write(text);
  };

  const perk = new Perk({
    adapter: http({
      request: remembered({ request, storage: { ...storage, write } }),
    }),
    schema,
  });

  const started = perk.start().then(() => device.text);

  await vi.advanceTimersByTimeAsync(50);

  expect(await started).toContain("granted");
});

test("storage that never finishes holds a good answer up no longer than your patience", async () => {
  useSlowTime();

  const { storage, request } = createDevice({ premium: { access: "granted" } });

  const perk = new Perk({
    adapter: http({
      request: remembered({
        request,
        storage: { ...storage, write: () => new Promise<void>(() => {}) },
      }),
    }),
    schema,
  });

  const started = perk.start();

  await vi.advanceTimersByTimeAsync(8_000);
  await started;

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(vi.getTimerCount()).toBe(0);
});

test("a text that this version did not write is no answer, and never replaces the real error", async () => {
  const { backend, request } = createDevice({});
  const { signal } = new AbortController();
  const identity = { id: "ada", key: "ada" };

  goOffline(backend);

  for (const kept of [
    null,
    5,
    {},
    { at: 0, keys: ["premium"] },
    { at: "0", keys: [], snapshot: { identity, entitlements: {} } },
    { at: 0, keys: [1], snapshot: { identity, entitlements: {} } },
    { at: 0, keys: [], snapshot: { identity: { id: 1 }, entitlements: {} } },
    { at: 0, keys: [], snapshot: { identity, entitlements: null } },
    { at: 0, keys: [], snapshot: { identity: null, entitlements: {} } },
    {
      at: 0,
      keys: [],
      snapshot: { identity: { id: "ada" }, entitlements: {} },
    },
    { at: 0, keys: [], snapshot: { identity, entitlements: [] } },
    { at: 0, keys: [], snapshot: { identity, entitlements: "none" } },
    ...[
      null,
      { access: "yes" },
      { access: "granted", until: "soon" },
      { access: "granted", recheckAt: "soon" },
      { access: "granted", limit: "many" },
    ].map((premium) => ({
      at: 0,
      keys: ["exports", "premium"],
      snapshot: {
        identity,
        entitlements: { exports: { access: "denied" }, premium },
      },
    })),
    ...[
      null,
      {},
      { issuedAt: "now", integrity: "unknown" },
      { issuedAt: null, integrity: "sure" },
    ].map((evidence) => ({
      at: 0,
      keys: [],
      snapshot: { identity, entitlements: {}, evidence },
    })),
  ]) {
    const read = remembered({
      request,
      storage: { read: () => JSON.stringify(kept), write: () => {} },
      now: () => 0,
    });

    await expect(
      read({ keys: ["premium"], mode: "normal", signal }),
      JSON.stringify(kept),
    ).rejects.toThrow("no internet");
  }
});

test("a slow old answer does not replace a newer one in storage", async () => {
  const { device, storage } = createDevice({});
  const release: { slow: () => void } = { slow: () => {} };
  let calls = 0;

  const read = remembered({
    storage,
    request: async (): Promise<HttpSnapshot<HttpEntitlement>> => {
      calls += 1;

      const access = calls === 1 ? "denied" : "granted";

      if (calls === 1) {
        await new Promise<void>((resolve) => {
          release.slow = resolve;
        });
      }

      return {
        identity: { id: "ada", key: "ada" },
        entitlements: { premium: { access } },
      };
    },
  });

  const { signal } = new AbortController();
  const slow = read({ keys: ["premium"], mode: "normal", signal });

  await read({ keys: ["premium"], mode: "normal", signal });
  release.slow();
  await slow;
  expect(device.text).toContain("granted");
});

test("everything that a backend may answer comes back from memory as it was", async () => {
  const answer = {
    premium: { access: "granted", until: 10 * DAY, recheckAt: null },
    exports: { access: "denied", until: 1, recheckAt: 1 },
    seats: { access: "granted", limit: 5 },
    widgets: { access: "granted", limit: "unlimited" },
    rooms: { access: "unknown", limit: null },
  } satisfies Record<string, HttpEntitlement>;

  const { backend, device, request, storage } = createDevice(answer);
  const read = remembered({ request, storage, now: () => device.time });
  const { signal } = new AbortController();

  const asked: HttpRequest = {
    keys: Object.keys(answer),
    mode: "normal",
    signal,
  };

  for (const id of ["ada", null]) {
    const identity = { id, key: "device" };

    device.text = JSON.stringify({
      at: 0,
      keys: asked.keys,
      snapshot: { identity, entitlements: answer },
    });
    goOffline(backend);
    device.time = 2;
    expect(await read(asked)).toMatchObject({
      identity,
      entitlements: {
        ...answer,
        premium: { access: "granted", until: 10 * DAY, recheckAt: 10 * DAY },
      },
    });
  }
});

test.each<[AdapterEvidence["integrity"], AdapterEvidence["integrity"]]>([
  ["verified", "unverified"],
  ["unverified", "unverified"],
  ["failed", "failed"],
  ["unknown", "unknown"],
])(
  "what was %s is %s from memory, with the time that the provider gave it",
  async (integrity, remains) => {
    const { backend, request, storage } = createDevice({});
    const { signal } = new AbortController();
    const asked: HttpRequest = { keys: [], mode: "normal", signal };

    const read = remembered({
      request: async () => ({
        ...(await request()),
        evidence: {
          source: "network",
          issuedAt: 5,
          revalidatedAt: 6,
          integrity,
        },
      }),
      storage,
    });

    await read(asked);
    goOffline(backend);
    expect((await read(asked)).evidence).toEqual({
      source: "cache",
      issuedAt: 5,
      revalidatedAt: null,
      integrity: remains,
    });
  },
);

test("an answer counts up to the longest time, and not a moment longer", async () => {
  const { backend, device, request, storage } = createDevice({});

  const read = remembered({
    request,
    storage,
    longest: DAY,
    now: () => device.time,
  });

  const { signal } = new AbortController();
  const asked: HttpRequest = { keys: [], mode: "normal", signal };

  await read(asked);
  goOffline(backend);
  device.time = DAY;
  expect((await read(asked)).evidence?.source).toBe("cache");
  device.time = DAY + 1;
  await expect(read(asked)).rejects.toThrow("no internet");
});

test("a read that nobody waits for any more does not look into the storage", async () => {
  const { backend, request } = createDevice({});
  const controller = new AbortController();
  const lookUp = vi.fn(() => null);

  const read = remembered({
    request,
    storage: { read: lookUp, write: () => {} },
  });

  goOffline(backend);
  controller.abort();
  await expect(
    read({ keys: [], mode: "normal", signal: controller.signal }),
  ).rejects.toThrow("no internet");
  expect(lookUp).not.toHaveBeenCalled();
});
