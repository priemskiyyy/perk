import { describe, expect, onTestFinished, test, vi } from "vitest";

import type { AdapterReadRequest } from "src/types/AdapterReadRequest";
import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { EntitlementSession } from "src/types/EntitlementSession";
import type { LimitAmount } from "src/types/LimitAmount";

export type EntitlementAdapterFixture = {
  /** A cold adapter over a fake or stubbed provider SDK, created for this test alone. */
  adapter: EntitlementAdapter;
  keys: readonly string[];
  /** The provider's change events. Leave it out when the provider reports no changes, such as a REST API. */
  provider?: {
    /** Makes the provider report a change, as its SDK would after a purchase. */
    update: () => void;
    /** How many change listeners the adapter holds on the provider. */
    listeners: () => number;
  };
  cleanup?: () => void | Promise<void>;
};

export type EntitlementAdapterConformanceOptions = {
  name: string;
  /** `managed` when the adapter switches subjects, `fixed` when the subject is set outside it. */
  identity: "managed" | "fixed";
  create: () => EntitlementAdapterFixture | Promise<EntitlementAdapterFixture>;
};

const FIRST_USER = "conformance-user-a";
const SECOND_USER = "conformance-user-b";
const READ_MODES: readonly AdapterReadRequest["mode"][] = ["normal", "refresh"];
const ACCESS = ["unknown", "granted", "denied"];

const expectTime = (time: number | null) => {
  if (time === null) {
    return;
  }

  expect(Number.isFinite(time)).toBe(true);
};

const expectLimit = (limit: LimitAmount | null) => {
  if (limit === null || limit === "unlimited") {
    return;
  }

  expect(limit).toBeGreaterThanOrEqual(0);
  expect(Number.isFinite(limit)).toBe(true);
};

const expectContract = (
  { identity, entitlement, evidence }: AdapterSnapshot,
  keys: readonly string[],
) => {
  expect(identity.key).toBeTypeOf("string");
  expect(identity.key).not.toBe("");
  expect(identity.id).not.toBe("");
  expectTime(evidence.issuedAt);
  expectTime(evidence.revalidatedAt);

  for (const key of keys) {
    const { access, recheckAt, limit = null } = entitlement(key);

    expect(ACCESS).toContain(access);
    expectTime(recheckAt);
    expectLimit(limit);
  }
};

/**
 * Registers the contract every entitlement adapter must keep. Call it at the
 * top level of `src/conformance.test.ts`, over a fake or a stubbed provider
 * SDK. It checks what types cannot: a decision for every requested key in
 * both read modes, subject keys and times that are real, a change listener
 * that disposal removes and invalidation that stops at disposal, when the
 * provider reports changes, and for managed
 * adapters, switches that reads then prove, that do nothing when repeated,
 * and that give every anonymous subject a key of its own.
 *
 * It cannot check how a provider's fields map onto access, whether evidence
 * is honest, or that no purchase API is called: keep those in the adapter's
 * own tests. Passing it over a fake proves nothing about a real device.
 *
 * @example
 * ```ts
 * testEntitlementAdapter({
 *   name: "revenuecat",
 *   identity: "managed",
 *   create: () => {
 *     const fake = fakeRevenueCat();
 *
 *     return {
 *       adapter: revenuecat({ sdk: fake.sdk }),
 *       keys: ["premium"],
 *       provider: { update: fake.emitCustomerInfo, listeners: () => fake.listeners.size },
 *     };
 *   },
 * });
 * ```
 */
export const testEntitlementAdapter = ({
  name,
  identity,
  create,
}: EntitlementAdapterConformanceOptions) => {
  const open = async () => {
    const fixture = await create();
    const invalidate = vi.fn();

    const session = fixture.adapter.open({
      keys: fixture.keys,
      invalidate,
      now: Date.now,
    });

    onTestFinished(async () => {
      session.dispose();
      await fixture.cleanup?.();
    });

    const read = async (mode: AdapterReadRequest["mode"] = "normal") => {
      const snapshot = await session.read({
        mode,
        signal: new AbortController().signal,
      });

      expectContract(snapshot, fixture.keys);

      return snapshot;
    };

    return { fixture, invalidate, session, read };
  };

  const switchTo = async (session: EntitlementSession, id: string | null) => {
    expect(session.identity).toBeTypeOf("function");
    await session.identity?.(id, { signal: new AbortController().signal });
  };

  describe(`${name} adapter conformance`, () => {
    test("the adapter names itself and opens on demand", async () => {
      const { adapter, cleanup } = await create();

      onTestFinished(async () => {
        await cleanup?.();
      });

      expect(adapter.name).toBeTypeOf("string");
      expect(adapter.name).not.toBe("");
      expect(adapter.open).toBeTypeOf("function");
    });

    test(`the session ${identity === "managed" ? "can" : "cannot"} switch subjects, as declared`, async () => {
      const { session } = await open();

      expect(typeof session.identity).toBe(
        identity === "managed" ? "function" : "undefined",
      );
    });

    test("the native handle is the same object on every read", async () => {
      const { session, read } = await open();
      const { native } = session;

      await read();
      await read("refresh");
      expect(session.native).toBe(native);
      expect(native).not.toBeUndefined();
    });

    test("every read decides every requested key, in both modes", async () => {
      const { read } = await open();

      for (const mode of READ_MODES) {
        await read(mode);
      }
    });

    test("repeating dispose is safe", async () => {
      const { session } = await open();

      session.dispose();
      session.dispose();
    });

    test("a provider change invalidates while open, and never after dispose", async ({
      skip,
    }) => {
      const { fixture, invalidate, session } = await open();
      const { provider } = fixture;

      if (provider === undefined) {
        return skip("The provider reports no changes.");
      }

      provider.update();
      expect(invalidate).toHaveBeenCalled();

      invalidate.mockClear();
      session.dispose();
      provider.update();
      expect(invalidate).not.toHaveBeenCalled();
    });

    test("dispose removes the listeners open added", async ({ skip }) => {
      const fixture = await create();
      const { provider } = fixture;

      onTestFinished(async () => {
        await fixture.cleanup?.();
      });

      if (provider === undefined) {
        return skip("The provider reports no changes.");
      }

      const before = provider.listeners();

      const session = fixture.adapter.open({
        keys: fixture.keys,
        invalidate: () => {},
        now: Date.now,
      });

      await vi.waitFor(() =>
        expect(provider.listeners()).toBeGreaterThan(before),
      );
      session.dispose();
      await vi.waitFor(() => expect(provider.listeners()).toBe(before));
    });

    if (identity === "fixed") {
      return;
    }

    test("after a switch to a user, reads belong to that user", async () => {
      const { session, read } = await open();

      await switchTo(session, FIRST_USER);

      expect((await read()).identity.id).toBe(FIRST_USER);
    });

    test("a switch whose signal has aborted leaves the subject alone", async () => {
      const { session, read } = await open();
      const before = await read();

      await new Promise<void>((resolve) => {
        resolve(
          session.identity?.(FIRST_USER, { signal: AbortSignal.abort() }),
        );
      }).catch(() => {});

      expect((await read()).identity).toEqual(before.identity);
    });

    test("switching to the current user again keeps the same subject", async () => {
      const { session, read } = await open();

      await switchTo(session, FIRST_USER);

      const before = await read();

      await switchTo(session, FIRST_USER);
      expect((await read()).identity).toEqual(before.identity);
    });

    test("another user is another subject key", async () => {
      const { session, read } = await open();

      await switchTo(session, FIRST_USER);

      const first = await read();

      await switchTo(session, SECOND_USER);

      const second = await read();

      expect(second.identity.id).toBe(SECOND_USER);
      expect(second.identity.key).not.toBe(first.identity.key);
    });

    test("an anonymous subject has a key of its own, and staying anonymous keeps it", async () => {
      const { session, read } = await open();

      await switchTo(session, FIRST_USER);

      const identified = await read();

      await switchTo(session, null);

      const anonymous = await read();

      await switchTo(session, null);

      const again = await read();

      expect(anonymous.identity.id).toBeNull();
      expect(anonymous.identity.key).not.toBe(identified.identity.key);
      expect(again.identity).toEqual(anonymous.identity);
    });
  });
};
