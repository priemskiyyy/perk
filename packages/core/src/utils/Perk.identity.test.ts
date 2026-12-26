import { expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { MockAdapterOptions } from "src/mock/createMockAdapter";
import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import { Perk } from "src/utils/Perk";
import {
  createPerk,
  flushMicrotasks,
  readAt,
  readView,
  schema,
  switchAt,
} from "src/utils/Perk.fixture";

const USER_A = { id: "user_a", key: "user_a" };

const startAsUserA = async (options: MockAdapterOptions = {}) => {
  const created = createPerk({
    entitlements: { premium: "granted" },
    identity: USER_A,
    ...options,
  });

  const started = created.perk.start();

  if (options.manual?.reads === true) {
    readAt(created.mock, 0).resolve();
  }

  await started;
  created.mock.reads.length = 0;

  return created;
};

test("identity() before start rejects with NOT_STARTED, and after dispose with DISPOSED", async () => {
  const { perk } = createPerk();

  await expect(perk.identity("user_a")).rejects.toMatchObject({
    code: "NOT_STARTED",
  });
  perk.dispose();
  await expect(perk.identity("user_a")).rejects.toMatchObject({
    code: "DISPOSED",
  });
});

test("an adapter that cannot switch subjects rejects identity() with UNSUPPORTED and keeps access", async () => {
  const { perk } = await startAsUserA({ fixed: true });

  await expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "UNSUPPORTED",
    message: "The mock adapter cannot switch subjects.",
  });
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a switch clears access, native records and evidence before the provider is called", async () => {
  const mock = createMockAdapter({
    entitlements: { premium: "granted" },
    identity: USER_A,
  });

  const seenByProvider: EntitlementAccess[] = [];

  const adapter: EntitlementAdapter = {
    name: "observed",
    open: (request) => {
      const session = mock.adapter.open(request);

      return {
        ...session,
        identity: (id, options) => {
          seenByProvider.push(perk.entitlement("premium").get());

          return session.identity?.(id, options);
        },
      };
    },
  };

  const perk = new Perk({ adapter, schema });

  await perk.start();

  const switched = perk.identity("user_b");

  expect(seenByProvider).toEqual(["unknown"]);
  expect(readView(perk)).toEqual({
    premium: "unknown",
    exports: "unknown",
    snapshot: null,
  });
  expect(perk.entitlement("premium").native.get()).toBeNull();
  expect(perk.status.get()).toEqual({
    state: "loading",
    operation: "identity",
  });

  await switched;
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("switching to the bound subject does nothing: no provider call and no clearing", async () => {
  const { mock, perk } = await startAsUserA();

  const status = perk.status.get();

  await perk.identity("user_a");

  expect(mock.switches).toEqual([]);
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toBe(status);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("asking for anonymous while anonymous creates no second anonymous subject", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  await perk.start();

  const subject = mock.identity;

  await perk.identity(null);

  expect(mock.switches).toEqual([]);
  expect(mock.identity).toBe(subject);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a user signing out clears access before the provider switches to anonymous", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const signedOut = perk.identity(null);

  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(switchAt(mock, 0).id).toBeNull();

  switchAt(mock, 0).resolve();
  await signedOut;
  expect(mock.identity.id).toBeNull();
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("A to B to C while A's switch is held: B never reaches the provider, and only C publishes", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { switches: true },
  });

  const toA = perk.start({ identity: "user_a" });
  const toB = perk.identity("user_b");
  const toC = perk.identity("user_c");

  await expect(toA).rejects.toMatchObject({ code: "SUPERSEDED" });
  await expect(toB).rejects.toMatchObject({ code: "SUPERSEDED" });
  expect(mock.switches.map((change) => change.id)).toEqual(["user_a"]);

  switchAt(mock, 0).resolve();
  await flushMicrotasks();
  expect(mock.reads).toEqual([]);
  expect(mock.switches.map((change) => change.id)).toEqual([
    "user_a",
    "user_c",
  ]);
  expect(perk.entitlement("premium").get()).toBe("unknown");

  switchAt(mock, 1).resolve();
  await toC;
  expect(mock.identity).toEqual({ id: "user_c", key: "user_c" });
  expect(mock.reads).toHaveLength(1);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a failed switch leaves access unknown and never restores the previous subject", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const failure = new Error("logIn failed");
  const switched = perk.identity("user_b");

  switchAt(mock, 0).reject(failure);
  await expect(switched).rejects.toMatchObject({
    code: "IDENTITY_FAILED",
    cause: failure,
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.snapshot.get()).toBeNull();
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "IDENTITY_FAILED" },
    evidence: null,
  });
  expect(mock.reads).toEqual([]);

  await expect(perk.refresh()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");

  const retried = perk.identity("user_b");

  switchAt(mock, 1).resolve();
  await retried;
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a switch tells status listeners once that it began, and once that it finished", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const listener = vi.fn();

  perk.status.subscribe(listener);

  const switched = perk.identity("user_b");

  expect(listener).toHaveBeenCalledOnce();

  switchAt(mock, 0).resolve();
  await switched;
  expect(listener).toHaveBeenCalledTimes(2);
  expect(perk.status.get()).toMatchObject({
    state: "ready",
    refreshing: false,
  });
});

test("reads queued behind a failed switch fail with it, and the status says why", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const failure = new Error("logIn failed");
  const switched = perk.identity("user_b");
  const refreshed = perk.refresh();

  mock.update();
  switchAt(mock, 0).reject(failure);

  await expect(switched).rejects.toMatchObject({ code: "IDENTITY_FAILED" });
  await expect(refreshed).rejects.toMatchObject({
    code: "IDENTITY_FAILED",
    cause: failure,
  });
  await flushMicrotasks();
  expect(mock.reads).toEqual([]);
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "IDENTITY_FAILED" },
  });
});

test("a refresh during a switch waits for the new subject, and shares its read", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const switched = perk.identity("user_b");
  const refreshed = perk.refresh();

  expect(mock.reads).toEqual([]);
  switchAt(mock, 0).resolve();
  await Promise.all([switched, refreshed]);

  expect(mock.reads.map((read) => read.request.mode)).toEqual(["refresh"]);
  expect(perk.snapshot.get()?.identity).toEqual({
    id: "user_b",
    key: "user_b",
  });
});

test("changes reported during a switch lead to one read of the new subject", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const switched = perk.identity("user_b");

  mock.update();
  mock.update();
  switchAt(mock, 0).resolve();
  await switched;
  await flushMicrotasks();

  expect(mock.reads).toHaveLength(1);
});

test("a switch rejects the previous subject's reads as SUPERSEDED and never publishes them", async () => {
  const { mock, perk } = await startAsUserA({ manual: { reads: true } });

  const refreshed = perk.refresh();
  const staleRead = readAt(mock, 0);
  const switched = perk.identity("user_b");

  await expect(refreshed).rejects.toMatchObject({ code: "SUPERSEDED" });
  expect(staleRead.request.signal.aborted).toBe(true);

  staleRead.resolve();
  await flushMicrotasks();
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.snapshot.get()).toBeNull();

  readAt(mock, 1).resolve();
  await switched;
  expect(perk.snapshot.get()?.identity).toMatchObject({ id: "user_b" });
});

test("the provider is never switched while a read is still in flight", async () => {
  const { mock, perk } = await startAsUserA({ manual: { reads: true } });

  const refreshed = perk.refresh();
  const switched = perk.identity("user_b");

  await expect(refreshed).rejects.toMatchObject({ code: "SUPERSEDED" });
  expect(mock.switches).toEqual([]);

  readAt(mock, 0).resolve();
  await flushMicrotasks();
  expect(mock.switches).toHaveLength(1);

  readAt(mock, 1).resolve();
  await switched;
});

test("asking twice for the same switch shares one provider call and one promise", async () => {
  const { mock, perk } = await startAsUserA({ manual: { switches: true } });

  const first = perk.identity("user_b");
  const second = perk.identity("user_b");

  expect(second).toBe(first);
  expect(mock.switches).toHaveLength(1);

  switchAt(mock, 0).resolve();
  await first;
});

test("a subject switched behind Perk's back is rejected, and access becomes unknown", async () => {
  const { mock, perk } = await startAsUserA();

  mock.identity = { id: "intruder", key: "intruder" };
  mock.update();
  await flushMicrotasks();

  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.snapshot.get()).toBeNull();
  expect(perk.status.get()).toMatchObject({
    state: "error",
    error: { code: "IDENTITY_MISMATCH" },
    evidence: null,
  });

  await perk.identity("intruder");
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("after a mismatch, asking for the bound subject switches the provider back to it", async () => {
  const { mock, perk } = await startAsUserA();

  mock.identity = { id: "intruder", key: "intruder" };
  mock.update();
  await flushMicrotasks();

  await perk.identity("user_a");

  expect(mock.switches.map((change) => change.id)).toEqual(["user_a"]);
  expect(mock.identity).toEqual(USER_A);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a Perk disposed while a switch is being replaced rejects the new switch with DISPOSED", async () => {
  const mock = createMockAdapter({ manual: { switches: true } });

  const adapter: EntitlementAdapter = {
    name: "aborting",
    open: (request) => {
      const session = mock.adapter.open(request);

      return {
        ...session,
        identity: (id, options) => {
          options.signal.addEventListener("abort", request.invalidate);

          return session.identity?.(id, options);
        },
      };
    },
  };

  const perk = new Perk({ adapter, schema });

  await perk.start();
  perk.identity("user_a").catch(() => {});
  perk.status.subscribe(perk.dispose);

  await expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "DISPOSED",
  });
});

test("another anonymous key is another subject, even though both are anonymous", async () => {
  const { mock, perk } = createPerk({ entitlements: { premium: "granted" } });

  await perk.start();

  mock.identity = { id: null, key: "anonymous-elsewhere" };
  mock.update();
  await flushMicrotasks();

  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.status.get()).toMatchObject({
    error: { code: "IDENTITY_MISMATCH" },
  });
});

test("the subject a switch asked for is the one its read must prove", async () => {
  const { mock, perk } = await startAsUserA({ manual: { reads: true } });

  const switched = perk.identity("user_b");

  await flushMicrotasks();
  readAt(mock, 0).resolve({ ...mock.snapshot(), identity: USER_A });

  await expect(switched).rejects.toMatchObject({ code: "IDENTITY_MISMATCH" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
});

test("an empty user id is refused and changes nothing", async () => {
  const { mock, perk } = await startAsUserA();

  await expect(perk.identity("")).rejects.toMatchObject({
    code: "INVALID_CONFIGURATION",
  });
  expect(mock.switches).toEqual([]);
  expect(perk.entitlement("premium").get()).toBe("granted");
});

test("a listener that switches subjects is not overwritten by the commit that notified it", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { switches: true },
  });

  const premium = perk.entitlement("premium");
  const listener = vi.fn();
  const asked: Promise<void>[] = [];

  premium.subscribe(() => {
    listener(premium.get());

    if (premium.get() === "granted" && mock.switches.length === 0) {
      asked.push(perk.identity("user_b"));
    }
  });
  await perk.start();

  expect(listener.mock.calls).toEqual([["granted"], ["unknown"]]);
  expect(premium.get()).toBe("unknown");
  expect(perk.status.get()).toEqual({
    state: "loading",
    operation: "identity",
  });

  switchAt(mock, 0).resolve();
  await expect(asked[0]).resolves.toBeUndefined();
});

test("a refresh behind the previous subject's refresh waits for the new subject", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const started = perk.start();

  readAt(mock, 0).resolve();
  await started;

  const superseded = expect(perk.refresh()).rejects.toMatchObject({
    code: "SUPERSEDED",
  });

  const switched = perk.identity("user_b");
  const refreshed = perk.refresh();

  readAt(mock, 1).resolve();
  await flushMicrotasks();
  expect(readAt(mock, 2).request.mode).toBe("refresh");
  readAt(mock, 2).resolve();
  await Promise.all([superseded, switched, refreshed]);
  expect(perk.snapshot.get()?.identity.id).toBe("user_b");
});

test("a refresh of the previous subject does not make the new subject's first read a stronger one", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });

  const superseded = [perk.start(), perk.refresh()].map((promise) =>
    expect(promise).rejects.toMatchObject({ code: "SUPERSEDED" }),
  );

  const switched = perk.identity("user_b");

  readAt(mock, 0).resolve();
  await flushMicrotasks();
  expect(readAt(mock, 1).request.mode).toBe("normal");
  readAt(mock, 1).resolve();
  await Promise.all([switched, ...superseded]);
});

test("the same key with another user id is another subject", async () => {
  const { mock, perk } = createPerk({ identity: { id: "a", key: "device" } });

  await perk.start();
  mock.identity = { id: "b", key: "device" };
  await expect(perk.refresh()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("the switch before may fail: that is no failure of the one that replaced it", async () => {
  const { mock, perk } = createPerk({
    entitlements: { premium: "granted" },
    manual: { switches: true },
  });

  await perk.start();

  const superseded = expect(perk.identity("user_b")).rejects.toMatchObject({
    code: "SUPERSEDED",
  });

  const latest = perk.identity("user_c");

  switchAt(mock, 0).reject(new Error("offline"));
  await flushMicrotasks();
  switchAt(mock, 1).resolve();
  await Promise.all([superseded, latest]);
  expect(perk.entitlement("premium").get()).toBe("granted");
});
