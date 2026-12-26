import { entitlement, limit, Perk, PerkError } from "@priemskiyyy/perk";
import type { AdapterEvidence } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { fakeBackend } from "src/fakeBackend.fixture";
import type { FakeSnapshot } from "src/fakeBackend.fixture";
import { http } from "src/http";
import type { HttpRequest } from "src/types/HttpRequest";

const signal = new AbortController().signal;
const schema = { premium: entitlement() };

const read = (backend: ReturnType<typeof fakeBackend>) =>
  http({ request: backend.request })
    .open({ keys: ["premium"], invalidate: () => {}, now: Date.now })
    .read({ mode: "normal", signal });

test("creating the adapter asks the client for nothing", () => {
  const backend = fakeBackend();

  http({ request: backend.request, identify: backend.identify });

  expect(backend.requests).toEqual([]);
});

test("each read hands the client the provider keys, the read mode and Perk's signal", async () => {
  const backend = fakeBackend();

  const session = http({ request: backend.request }).open({
    keys: ["premium", "pro_exports"],
    invalidate: () => {},
    now: Date.now,
  });

  await session.read({ mode: "refresh", signal });

  expect(backend.requests).toEqual([
    { keys: ["premium", "pro_exports"], mode: "refresh", signal },
  ]);
});

test("a record decides its key with its own recheck hint, and a key the answer leaves out is denied", async () => {
  const backend = fakeBackend();

  backend.grant("guest-1", "premium", { recheckAt: 1_000 });
  backend.grant("guest-1", "exports", { access: "denied" });
  backend.grant("guest-1", "ai", { access: "unknown" });

  const snapshot = await read(backend);

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { access: "granted", recheckAt: 1_000, plan: "pro" },
    recheckAt: 1_000,
    limit: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { access: "denied" },
    recheckAt: null,
  });
  expect(snapshot.entitlement("ai").access).toBe("unknown");
  expect(snapshot.entitlement("teams")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("a record without a recheck hint has none", async () => {
  const snapshot = await http({
    request: () => ({
      identity: { id: null, key: "guest" },
      entitlements: { premium: { access: "granted" } },
    }),
  })
    .open({ keys: ["premium"], invalidate: () => {}, now: Date.now })
    .read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium").recheckAt).toBeNull();
});

test("names like constructor and __proto__ are denied, not found on Object.prototype", async () => {
  const snapshot = await read(fakeBackend());

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("the answer's subject and body are the snapshot's, and the evidence the client proves is published as it is", async () => {
  const evidence: AdapterEvidence = {
    source: "network",
    issuedAt: 1_000,
    revalidatedAt: 1_000,
    integrity: "verified",
  };

  const body = {
    identity: { id: "user_42", key: "user_42" },
    entitlements: {},
    evidence,
  };

  const snapshot = await http({ request: () => body })
    .open({ keys: [], invalidate: () => {}, now: Date.now })
    .read({ mode: "normal", signal });

  expect(snapshot.identity).toEqual({ id: "user_42", key: "user_42" });
  expect(snapshot.native).toBe(body);
  expect(snapshot.evidence).toBe(evidence);
});

test("an answer without evidence claims nothing about freshness or integrity", async () => {
  expect((await read(fakeBackend())).evidence).toEqual({
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  });
});

test("without identify the credentials decide the subject, and perk.identity() is unsupported", async () => {
  const backend = fakeBackend();

  const perk = new Perk({
    adapter: http({ request: backend.request }),
    schema,
  });

  await perk.start();

  await expect(perk.identity("user_42")).rejects.toMatchObject({
    code: "UNSUPPORTED",
  });
  expect(backend.requests).toHaveLength(1);
});

test("identify runs the application's sign-in change, and the read after it must prove the new user", async () => {
  const backend = fakeBackend();
  const identify = vi.fn(backend.identify);

  backend.grant("user_42", "premium");

  const perk = new Perk({
    adapter: http({ request: backend.request, identify }),
    schema,
  });

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("denied");

  await perk.identity("user_42");
  expect(identify).toHaveBeenCalledWith("user_42", {
    signal: expect.any(AbortSignal),
  });
  expect(perk.entitlement("premium").get()).toBe("granted");

  const unchanged = new Perk({
    adapter: http({ request: backend.request, identify: () => {} }),
    schema,
  });

  await unchanged.start();

  await expect(unchanged.identity("user_43")).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(unchanged.entitlement("premium").get()).toBe("unknown");
});

test("a PerkError from the client keeps its code, and any other failure is a failed read", async () => {
  const failure = new PerkError({
    code: "READ_FAILED",
    message: "The entitlements endpoint answered 503.",
  });

  const offline = new TypeError("offline");

  const request = vi
    .fn<(request: HttpRequest) => Promise<FakeSnapshot>>()
    .mockRejectedValueOnce(failure)
    .mockRejectedValueOnce(offline);

  const perk = new Perk({ adapter: http({ request }), schema });

  await expect(perk.start()).rejects.toBe(failure);
  await expect(perk.start()).rejects.toMatchObject({
    code: "READ_FAILED",
    cause: offline,
  });
});

test("a limit is the amount the backend sends, and none when the answer leaves it out", async () => {
  const backend = fakeBackend();

  backend.grant("guest-1", "widgets", { limit: 5 });

  const perk = new Perk({
    adapter: http({ request: backend.request }),
    schema: { widgets: limit(), exports: limit() },
  });

  await perk.start();
  expect(perk.limit("widgets").get()).toBe(5);
  expect(perk.limit("exports").get()).toBe(0);
  perk.dispose();
});

test("watch reads again while Perk is started, and stops with it", async () => {
  const backend = fakeBackend();
  const listeners = new Set<() => void>();

  const perk = new Perk({
    adapter: http({
      request: backend.request,
      watch: (invalidate) => {
        listeners.add(invalidate);

        return () => listeners.delete(invalidate);
      },
    }),
    schema,
  });

  expect(listeners.size).toBe(0);
  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("denied");

  backend.grant("guest-1", "premium");

  for (const listener of listeners) {
    listener();
  }

  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );
  perk.dispose();
  expect(listeners.size).toBe(0);
});
