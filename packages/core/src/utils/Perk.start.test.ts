import { expect, test } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import { entitlement } from "src/utils/entitlement";
import { Perk } from "src/utils/Perk";
import {
  createPerk,
  flushMicrotasks,
  readAt,
  readView,
  schema,
  switchAt,
} from "src/utils/Perk.fixture";
import { PerkError } from "src/utils/PerkError";

test("before start every entitlement is unknown, the status is idle, and nothing is opened or read", () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  expect(readView(perk)).toEqual({
    premium: "unknown",
    exports: "unknown",
    snapshot: null,
  });
  expect(perk.status.get()).toEqual({ state: "idle" });
  expect(perk.native.get()).toBeNull();
  expect(perk.entitlement("premium").native.get()).toBeNull();
  expect(mock.sessions).toEqual([]);
  expect(mock.reads).toEqual([]);
});

test("a name returns the same handle every time, and getting it reads nothing", () => {
  const { mock, perk } = createPerk();

  expect(perk.entitlement("premium")).toBe(perk.entitlement("premium"));
  expect(perk.entitlement("premium").status).toBe(perk.status);
  expect(mock.sessions).toEqual([]);
});

test("an undeclared name is a configuration error", () => {
  const { perk } = createPerk();

  // @ts-expect-error -- "gold" is not declared.
  expect(() => perk.entitlement("gold")).toThrow(
    expect.objectContaining({
      code: "INVALID_CONFIGURATION",
      message: 'Perk has no entitlement named "gold".',
    }),
  );
});

test("construction refuses empty names and a timeout setTimeout cannot hold", () => {
  const { adapter } = createMockAdapter();

  for (const unnamed of [entitlement(), entitlement({ key: "pro" })]) {
    expect(() => new Perk({ adapter, schema: { "": unnamed } })).toThrow(
      "Entitlement and limit names and provider keys must be nonempty.",
    );
  }

  expect(
    () => new Perk({ adapter, schema: { premium: entitlement({ key: "" }) } }),
  ).toThrow("Entitlement and limit names and provider keys must be nonempty.");

  for (const timeout of [0, -1, Number.NaN, 2 ** 31]) {
    expect(() => new Perk({ adapter, schema, timeout })).toThrow(
      expect.objectContaining({ code: "INVALID_CONFIGURATION" }),
    );
  }

  expect(
    () => new Perk({ adapter, schema, timeout: 2 ** 31 - 1 }),
  ).not.toThrow();
});

test("start opens one session for the deduplicated provider keys and reads once", async () => {
  const mock = createMockAdapter({ entitlements: { pro: "granted" } });

  const perk = new Perk({
    adapter: mock.adapter,
    schema: {
      premium: entitlement({ key: "pro" }),
      plus: entitlement({ key: "pro" }),
      exports: entitlement(),
    },
  });

  await perk.start();

  expect(mock.sessions.map((session) => session.keys)).toEqual([
    ["pro", "exports"],
  ]);
  expect(mock.reads.map((read) => read.request.mode)).toEqual(["normal"]);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("plus").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  expect(perk.native.get()).toBe(mock);
});

test("one snapshot updates every entitlement and the raw snapshot in the same commit", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted", pro_exports: "granted" },
  });

  const seen: ReturnType<typeof readView>[] = [];

  perk.entitlement("premium").subscribe(() => seen.push(readView(perk)));
  perk.entitlement("exports").subscribe(() => seen.push(readView(perk)));
  await perk.start();

  const view = {
    premium: "granted",
    exports: "granted",
    snapshot: {
      identity: mock.identity,
      entitlements: { premium: "granted", pro_exports: "granted" },
    },
  };

  expect(seen).toEqual([view, view]);
});

test("concurrent starts share one session and one read", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const first = perk.start();
  const second = perk.start();

  expect(mock.sessions).toHaveLength(1);
  expect(mock.reads).toHaveLength(1);
  expect(perk.status.get()).toEqual({ state: "loading", operation: "start" });

  readAt(mock, 0).resolve();
  await Promise.all([first, second]);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("start resolves at once when a snapshot is already accepted", async () => {
  const { mock, perk } = createPerk();

  await perk.start();
  await perk.start();

  expect(mock.reads).toHaveLength(1);
});

test("a failed first read rejects, leaves access unknown, keeps the session, and a later start retries", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const failure = new Error("offline");
  const started = perk.start();

  readAt(mock, 0).reject(failure);
  await expect(started).rejects.toMatchObject({
    code: "READ_FAILED",
    cause: failure,
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "READ_FAILED" },
    evidence: null,
  });
  expect(mock.sessions[0]?.disposed).toBe(false);

  const retried = perk.start();

  expect(perk.status.get()).toEqual({ state: "loading", operation: "refresh" });
  readAt(mock, 1).resolve();
  await retried;
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.status.get()).toMatchObject({ state: "ready" });
});

test("a later start retries a failed switch before it reads", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { switches: true },
  });

  const started = perk.start({ identity: "user_1" });

  switchAt(mock, 0).reject(new Error("logIn failed"));
  await expect(started).rejects.toMatchObject({ code: "IDENTITY_FAILED" });

  const retried = perk.start();

  expect(perk.status.get()).toEqual({ state: "loading", operation: "start" });
  switchAt(mock, 1).resolve();
  await retried;
  expect(mock.switches.map((change) => change.id)).toEqual([
    "user_1",
    "user_1",
  ]);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a bare start after a mismatch reads again and never switches the provider back", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  await perk.start();
  mock.identity = { id: "user_1", key: "user_1" };
  mock.update();
  await flushMicrotasks();

  await expect(perk.start()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(mock.switches).toEqual([]);
  expect(mock.identity.id).toBe("user_1");
});

test("a retried start joins a read already in flight instead of switching again", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const started = perk.start({ identity: "user_1" });

  await flushMicrotasks();
  readAt(mock, 0).reject(new Error("offline"));
  await expect(started).rejects.toMatchObject({ code: "READ_FAILED" });

  const refreshed = perk.refresh();
  const retried = perk.start();

  expect(mock.switches).toHaveLength(1);
  readAt(mock, 1).resolve();
  await Promise.all([refreshed, retried]);
  expect(readAt(mock, 1).request.mode).toBe("refresh");
});

test("a second start joins the first read, even with a change queued behind it", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const first = perk.start();

  mock.update();

  let joined = false;

  perk.start().then(() => {
    joined = true;
  });
  readAt(mock, 0).resolve();
  await first;
  await flushMicrotasks();
  expect(joined).toBe(true);
});

test("an identity passed as undefined is refused, so a missing user is never read as the provider's subject", async () => {
  const { mock, perk } = createPerk();

  // @ts-expect-error -- without exactOptionalPropertyTypes, `identity: user?.id` compiles to this.
  await expect(perk.start({ identity: undefined })).rejects.toMatchObject({
    code: "INVALID_CONFIGURATION",
  });
  expect(mock.sessions).toEqual([]);
});

test("a provider change recovers from a failed first read without another start", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { reads: true },
  });

  const started = perk.start();

  readAt(mock, 0).reject(new Error("offline"));
  await expect(started).rejects.toThrow(PerkError);

  mock.update();
  readAt(mock, 1).resolve();
  await flushMicrotasks();
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("an adapter whose open throws rejects with OPEN_FAILED, and a later start opens again", async () => {
  const mock = createMockAdapter({ entitlements: { premium: "granted" } });
  const failure = new Error("Purchases is not configured");

  let attempts = 0;

  const adapter: EntitlementAdapter = {
    name: "flaky",
    open: (request) => {
      attempts += 1;

      if (attempts === 1) {
        throw failure;
      }

      return mock.adapter.open(request);
    },
  };

  const perk = new Perk({ adapter, schema });

  await expect(perk.start()).rejects.toMatchObject({
    code: "OPEN_FAILED",
    cause: failure,
    message: "The flaky adapter could not open a session.",
  });
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "OPEN_FAILED" },
    evidence: null,
  });
  expect(perk.native.get()).toBeNull();

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(attempts).toBe(2);
});

test("start after dispose rejects with DISPOSED and opens nothing", async () => {
  const { mock, perk } = createPerk();

  perk.dispose();

  await expect(perk.start()).rejects.toMatchObject({ code: "DISPOSED" });
  expect(mock.sessions).toEqual([]);
});

test("start with an identity switches the provider before its first read", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { switches: true },
  });

  const started = perk.start({ identity: "user_1" });

  expect(mock.switches.map((change) => change.id)).toEqual(["user_1"]);
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toEqual({ state: "loading", operation: "start" });

  switchAt(mock, 0).resolve();
  await started;
  expect(mock.reads).toHaveLength(1);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("start with null makes the provider's subject anonymous", async () => {
  const { mock, perk } = createPerk({
    identity: { id: "user_1", key: "user_1" },
  });

  await perk.start({ identity: null });

  expect(mock.switches.map((change) => change.id)).toEqual([null]);
  expect(mock.identity.id).toBeNull();
});

test("an adapter that cannot switch subjects starts only on the subject it is already on", async () => {
  const onUser = createPerk({
    fixed: true,
    entitlements: { premium: "granted" },
    identity: { id: "user_1", key: "user_1" },
  });

  await onUser.perk.start({ identity: "user_1" });
  expect(onUser.perk.entitlement("premium").get()).toBe("granted");

  const onOther = createPerk({
    fixed: true,
    entitlements: { premium: "granted" },
    identity: { id: "user_2", key: "user_2" },
  });

  await expect(
    onOther.perk.start({ identity: "user_1" }),
  ).rejects.toMatchObject({ code: "IDENTITY_MISMATCH" });
  expect(onOther.perk.entitlement("premium").get()).toBe("unknown");
});

test("starting again for another subject is a configuration error: identity() switches", async () => {
  const { perk } = createPerk();

  await perk.start({ identity: "user_1" });

  await expect(perk.start({ identity: "user_2" })).rejects.toMatchObject({
    code: "INVALID_CONFIGURATION",
  });
  await expect(perk.start({ identity: "user_1" })).resolves.toBeUndefined();
});

test("an empty identity is refused before anything opens", async () => {
  const { mock, perk } = createPerk();

  await expect(perk.start({ identity: "" })).rejects.toMatchObject({
    code: "INVALID_CONFIGURATION",
  });
  expect(mock.sessions).toEqual([]);
});

test("a change reported while the adapter opens is covered by the first read", async () => {
  const mock = createMockAdapter();

  const adapter: EntitlementAdapter = {
    name: "eager",
    open: (request) => {
      request.invalidate();

      const session = mock.adapter.open(request);

      request.invalidate();

      return session;
    },
  };

  const perk = new Perk({ adapter, schema });

  await perk.start();
  await flushMicrotasks();
  expect(mock.reads).toHaveLength(1);
});

test("a start called from inside the adapter's open cannot open a second session", async () => {
  const mock = createMockAdapter();
  const reentered: Promise<void>[] = [];

  const adapter: EntitlementAdapter = {
    name: "reentrant",
    open: (request) => {
      reentered.push(perk.start());

      return mock.adapter.open(request);
    },
  };

  const perk = new Perk({ adapter, schema });

  await perk.start();
  await expect(reentered[0]).rejects.toMatchObject({
    code: "INVALID_CONFIGURATION",
  });
  expect(mock.sessions).toHaveLength(1);
});

test("an adapter's open that disposes the Perk leaves it disposed, with the session released", async () => {
  const mock = createMockAdapter();

  const adapter: EntitlementAdapter = {
    name: "disposing",
    open: (request) => {
      const session = mock.adapter.open(request);

      perk.dispose();

      return session;
    },
  };

  const perk = new Perk({ adapter, schema });

  await expect(perk.start()).rejects.toMatchObject({ code: "DISPOSED" });
  expect(perk.status.get()).toEqual({ state: "disposed" });
  expect(mock.sessions[0]?.disposed).toBe(true);
});
