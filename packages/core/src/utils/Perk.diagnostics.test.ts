import { expect, test, vi } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import { entitlement } from "src/utils/entitlement";
import { limit } from "src/utils/limit";
import { Perk } from "src/utils/Perk";
import { createPerk, readAt, schema } from "src/utils/Perk.fixture";

test("diagnostics describe a Perk that has not started, and reading them opens nothing", () => {
  const { mock, perk } = createPerk();

  expect(perk.diagnostics.get()).toEqual({
    adapter: "mock",
    status: { state: "idle" },
    identity: null,
    recheckAt: null,
    entitlements: [
      { name: "premium", key: "premium", access: "unknown", recheckAt: null },
      {
        name: "exports",
        key: "pro_exports",
        access: "unknown",
        recheckAt: null,
      },
    ],
    limits: [],
  });
  expect(mock.sessions).toEqual([]);
});

test("diagnostics follow the accepted snapshot and name no user", async () => {
  const { perk } = createPerk(
    {
      identity: { id: "user_1", key: "user_1" },
      entitlements: { premium: "granted" },
      recheckAt: { premium: 5_000, pro_exports: 500 },
    },
    { now: () => 1_000 },
  );

  const listener = vi.fn();

  perk.diagnostics.subscribe(listener);
  await perk.start();

  const diagnostics = perk.diagnostics.get();

  expect(diagnostics).toMatchObject({
    identity: { kind: "identified" },
    recheckAt: 10_000,
    entitlements: [
      { name: "premium", key: "premium", access: "granted", recheckAt: 5_000 },
      { name: "exports", key: "pro_exports", access: "denied", recheckAt: 500 },
    ],
  });
  expect(JSON.stringify(diagnostics)).not.toContain("user_1");
  expect(perk.diagnostics.get()).toBe(diagnostics);
  expect(listener).toHaveBeenCalled();
});

test("an anonymous subject is reported as anonymous, and a switch clears it", async () => {
  const { mock, perk } = createPerk({ manual: { switches: true } });

  await perk.start();
  expect(perk.diagnostics.get().identity).toEqual({ kind: "anonymous" });

  const switched = perk.identity("user_1");

  expect(perk.diagnostics.get().identity).toBeNull();
  mock.switches[0]?.resolve();
  await switched;
  expect(perk.diagnostics.get().identity).toEqual({ kind: "identified" });
});

test("a failure shows in diagnostics as its code and message, without the provider's error", async () => {
  const { mock, perk } = createPerk({ manual: { reads: true } });
  const started = perk.start();

  readAt(mock, 0).reject(new Error("Subscriber user_secret_42 not found"));
  await expect(started).rejects.toThrow();

  expect(perk.diagnostics.get().status).toEqual({
    state: "error",
    error: {
      code: "READ_FAILED",
      message: "The mock adapter could not read entitlements.",
    },
    evidence: null,
  });
  expect(perk.diagnostics.get().status).not.toHaveProperty("error.cause");
});

test("a change that changes nothing tells no listener, and a new native object does", async () => {
  const mock = createMockAdapter({ manual: { reads: true } });

  let native = { version: 1 };

  const adapter: EntitlementAdapter<{ version: number }> = {
    name: "observed",
    open: (request) => {
      const { read, dispose } = mock.adapter.open(request);

      return {
        get native() {
          return native;
        },
        read,
        dispose,
      };
    },
  };

  const perk = new Perk({ adapter, schema });
  const started = perk.start();
  const handleChange = vi.fn();

  perk.diagnostics.subscribe(handleChange);
  mock.update();
  mock.update();
  expect(handleChange).not.toHaveBeenCalled();
  native = { version: 2 };
  mock.update();
  expect(perk.native.get()).toEqual({ version: 2 });
  perk.dispose();
  await expect(started).rejects.toMatchObject({ code: "DISPOSED" });
});

test("diagnostics show for each entitlement and limit when it is read again", async () => {
  const at = Date.now() + 60_000;

  const { adapter } = createMockAdapter({
    limits: { seats: 5 },
    recheckAt: { premium: at, seats: at + 1 },
  });

  const perk = new Perk({
    adapter,
    schema: { premium: entitlement(), seats: limit() },
  });

  await perk.start();

  const { entitlements, limits } = perk.diagnostics.get();

  expect(entitlements).toMatchObject([{ name: "premium", recheckAt: at }]);
  expect(limits).toMatchObject([
    { name: "seats", limit: 5, recheckAt: at + 1 },
  ]);
  perk.dispose();
});
