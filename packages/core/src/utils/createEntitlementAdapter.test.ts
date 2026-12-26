import { expect, test, vi } from "vitest";

import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { EntitlementSession } from "src/types/EntitlementSession";
import { createEntitlementAdapter } from "src/utils/createEntitlementAdapter";

const SNAPSHOT: AdapterSnapshot<null, null> = {
  identity: { id: null, key: "anonymous-1" },
  native: null,
  entitlement: () => ({ access: "denied", native: null, recheckAt: null }),
  evidence: {
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  },
};

class Session implements EntitlementSession<string, null, null> {
  native = "sdk";
  calls: string[] = [];

  read() {
    this.calls.push("read");

    return SNAPSHOT;
  }

  identity() {
    this.calls.push(`identity on ${this.native}`);
  }

  dispose() {
    this.calls.push("dispose");
  }
}

test("the wrapped session keeps the name, the native handle and each method's this", async () => {
  const session = new Session();

  const adapter = createEntitlementAdapter({
    name: "classy",
    open: () => session,
  });

  const opened = adapter.open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  const signal = new AbortController().signal;

  expect(adapter.name).toBe("classy");
  expect(opened.native).toBe("sdk");
  await opened.read({ mode: "normal", signal });
  await opened.identity?.(null, { signal });
  expect(session.calls).toEqual(["read", "identity on sdk"]);
});

test("a session without identity stays without it", () => {
  const adapter = createEntitlementAdapter({
    name: "fixed",
    open: () => ({ native: null, read: () => SNAPSHOT, dispose: () => {} }),
  });

  expect(
    adapter.open({ keys: [], invalidate: () => {}, now: Date.now }),
  ).not.toHaveProperty("identity");
});

test("dispose runs once, and invalidate is silent from the moment it starts", () => {
  const session = new Session();
  const invalidate = vi.fn();

  let providerInvalidate = () => {};

  const adapter = createEntitlementAdapter({
    name: "listening",
    open: (request) => {
      providerInvalidate = request.invalidate;

      return {
        native: session.native,
        read: () => SNAPSHOT,
        dispose: () => {
          session.dispose();
          request.invalidate();
        },
      };
    },
  });

  const opened = adapter.open({ keys: [], invalidate, now: Date.now });

  providerInvalidate();
  expect(invalidate).toHaveBeenCalledOnce();

  opened.dispose();
  opened.dispose();
  providerInvalidate();
  expect(invalidate).toHaveBeenCalledOnce();
  expect(session.calls).toEqual(["dispose"]);
});

test("the mapping opens with Perk's keys and clock", () => {
  const open = vi.fn(() => ({
    native: null,
    read: () => SNAPSHOT,
    dispose: () => {},
  }));

  const now = () => 1_000;

  createEntitlementAdapter({ name: "clocked", open }).open({
    keys: ["premium"],
    invalidate: () => {},
    now,
  });

  expect(open).toHaveBeenCalledWith(
    expect.objectContaining({ keys: ["premium"], now }),
  );
});

test("an adapter that knows limits still says so", () => {
  const open = () => ({
    native: null,
    read: () => Promise.reject(new Error("not asked")),
    dispose: () => {},
  });

  expect(
    createEntitlementAdapter({ name: "backend", limits: true, open }).limits,
  ).toBe(true);
  expect(
    createEntitlementAdapter({ name: "backend", open }),
  ).not.toHaveProperty("limits");
});
