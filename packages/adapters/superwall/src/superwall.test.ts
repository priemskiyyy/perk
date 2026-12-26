import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { fakeSuperwall } from "src/fakeSuperwall.fixture";
import { superwall } from "src/superwall";

const USER = "user_42";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(registerPlacement|getPresentationResult|purchase|restorePurchases|setSubscriptionStatus|dismiss)/;

const PREMIUM = { id: "premium", type: "SERVICE_LEVEL" };

const open = (fake: ReturnType<typeof fakeSuperwall>, invalidate = () => {}) =>
  superwall({ sdk: fake.sdk }).open({
    keys: ["premium", "exports"],
    invalidate,
    now: Date.now,
  });

const read = async (
  fake: ReturnType<typeof fakeSuperwall>,
  mode: "normal" | "refresh" = "normal",
) => open(fake).read({ mode, signal });

test("creating the adapter calls nothing on the SDK", () => {
  const fake = fakeSuperwall();

  superwall({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});

test("an active status grants the entitlements it lists and denies the rest, with Superwall's record as native", async () => {
  const snapshot = await read(
    fakeSuperwall({ status: { status: "ACTIVE", entitlements: [PREMIUM] } }),
  );

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: PREMIUM,
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("an inactive status denies every entitlement", async () => {
  const snapshot = await read(
    fakeSuperwall({ status: { status: "INACTIVE" } }),
  );

  expect(snapshot.entitlement("premium")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("an unknown status decides nothing: every entitlement stays unknown, never denied", async () => {
  const snapshot = await read(fakeSuperwall({ status: { status: "UNKNOWN" } }));

  for (const key of ["premium", "exports"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "unknown",
      native: null,
      recheckAt: null,
    });
  }
});

test("names like constructor and __proto__ are denied, not found on Object.prototype", async () => {
  const snapshot = await read(
    fakeSuperwall({ status: { status: "ACTIVE", entitlements: [PREMIUM] } }),
  );

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key).access).toBe("denied");
  }
});

test("the alias is the anonymous subject's key, and an identified user's key is the user id", async () => {
  const fake = fakeSuperwall();
  const session = open(fake);

  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: "$SuperwallAlias:1",
  });

  await session.identity?.(USER, { signal });

  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: USER,
    key: USER,
  });
});

test("an empty or non-string appUserId is not a user", async () => {
  for (const appUserId of ["", 42, null]) {
    const fake = fakeSuperwall();

    const sdk = {
      ...fake.sdk,
      getUserAttributes: async () => ({
        aliasId: fake.state.aliasId,
        appUserId,
      }),
    };

    const session = superwall({ sdk }).open({
      keys: [],
      invalidate: () => {},
      now: Date.now,
    });

    expect((await session.read({ mode: "normal", signal })).identity).toEqual({
      id: null,
      key: "$SuperwallAlias:1",
    });
  }
});

test("a Superwall without a user fails the read instead of inventing a subject", async () => {
  const fake = fakeSuperwall();
  const sdk = { ...fake.sdk, getUserAttributes: async () => ({}) };

  const session = superwall({ sdk }).open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "READ_FAILED",
  });
});

test("a user switched during a read fails the read as a mismatch", async () => {
  const fake = fakeSuperwall();

  const sdk = {
    ...fake.sdk,
    getSubscriptionStatus: async () => {
      const status = await fake.sdk.getSubscriptionStatus();

      await fake.sdk.identify("intruder");

      return status;
    },
  };

  const session = superwall({ sdk }).open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("Superwall proves nothing about when its status was decided, and refresh reads like a normal read", async () => {
  const fake = fakeSuperwall();
  const session = open(fake);

  fake.calls.length = 0;
  await session.read({ mode: "normal", signal });

  const normal = [...fake.calls];

  fake.calls.length = 0;

  const snapshot = await session.read({ mode: "refresh", signal });

  expect(fake.calls).toEqual(normal);
  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  });
});

test("switching to the current user identifies once, and not again", async () => {
  const fake = fakeSuperwall();
  const session = open(fake);

  await session.identity?.(USER, { signal });
  await session.identity?.(USER, { signal });

  expect(fake.calls.filter((call) => call.startsWith("identify"))).toEqual([
    `identify ${USER}`,
  ]);
});

test("switching to anonymous resets an identified user once, and never an anonymous one", async () => {
  const fake = fakeSuperwall();
  const session = open(fake);

  await session.identity?.(null, { signal });
  await session.identity?.(USER, { signal });
  await session.identity?.(null, { signal });
  await session.identity?.(null, { signal });

  expect(fake.calls.filter((call) => call === "reset")).toHaveLength(1);
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: "$SuperwallAlias:2",
  });
});

test("a status change asks Perk to read again, and disposal removes that session's listener only", () => {
  const fake = fakeSuperwall();
  const first = vi.fn();
  const second = vi.fn();

  const firstSession = open(fake, first);

  open(fake, second);
  fake.emitStatusChange();
  firstSession.dispose();
  fake.emitStatusChange();

  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledTimes(2);
  expect(fake.listeners.size).toBe(1);
});

test("a status Superwall decides later reaches Perk, and no paywall, purchase, restore or status-setting API is called", async () => {
  const fake = fakeSuperwall();

  const perk = new Perk({
    adapter: superwall({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: USER });
  expect(perk.entitlement("premium").get()).toBe("unknown");

  fake.state.status = { status: "ACTIVE", entitlements: [PREMIUM] };
  fake.emitStatusChange();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );

  await perk.refresh();
  await perk.identity(null);
  await perk.identity("user_43");
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});
