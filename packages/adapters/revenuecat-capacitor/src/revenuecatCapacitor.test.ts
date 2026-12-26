import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { fakeRevenueCatCapacitor } from "src/fakeRevenueCatCapacitor.fixture";
import { revenuecatCapacitor } from "src/revenuecatCapacitor";

const USER = "user_42";
const signal = new AbortController().signal;
const FORBIDDEN = /^(purchase|restore|sync|getOfferings)/;

const open = (
  fake: Pick<ReturnType<typeof fakeRevenueCatCapacitor>, "sdk">,
  invalidate = () => {},
) =>
  revenuecatCapacitor({ sdk: fake.sdk }).open({
    keys: ["premium", "exports"],
    invalidate,
    now: Date.now,
  });

const read = async (
  fake: ReturnType<typeof fakeRevenueCatCapacitor>,
  mode: "normal" | "refresh" = "normal",
) => open(fake).read({ mode, signal });

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("creating the adapter calls nothing on the plugin", () => {
  const fake = fakeRevenueCatCapacitor();

  revenuecatCapacitor({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});

test("an entitlement is granted while CustomerInfo lists it active, and denied otherwise, with its own record either way", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });

  fake.grant(USER, "premium");
  fake.grant(USER, "exports", { isActive: false, expirationDateMillis: 5 });

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      identifier: "premium",
      willRenew: true,
      isActive: true,
      expirationDateMillis: null,
    },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { identifier: "exports", isActive: false },
    recheckAt: null,
  });
  expect(snapshot.entitlement("ai")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("names like constructor and __proto__ are denied, not found on Object.prototype", async () => {
  const snapshot = await read(fakeRevenueCatCapacitor());

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("an active entitlement's expiry is its recheck hint, and lifetime access has none", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });

  fake.grant(USER, "premium", { isActive: true, expirationDateMillis: 1_000 });
  fake.grant(USER, "exports");

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium").recheckAt).toBe(1_000);
  expect(snapshot.entitlement("exports").recheckAt).toBeNull();
});

test("the request date is when the snapshot was issued; the source stays unknown and nothing is claimed revalidated", async () => {
  const snapshot = await read(
    fakeRevenueCatCapacitor({ requestDate: "2026-09-24T12:00:00.000Z" }),
    "refresh",
  );

  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: Date.UTC(2026, 8, 24, 12),
    revalidatedAt: null,
    integrity: "unverified",
  });
  expect(
    (await read(fakeRevenueCatCapacitor({ requestDate: "yesterday" }))).evidence
      .issuedAt,
  ).toBeNull();
});

test.each([
  ["VERIFIED", "verified"],
  ["VERIFIED_ON_DEVICE", "verified"],
  ["NOT_REQUESTED", "unverified"],
  ["FAILED", "failed"],
  ["constructor", "unknown"],
])(
  "the Trusted Entitlements verdict %s is %s integrity",
  async (verification, integrity) => {
    const snapshot = await read(fakeRevenueCatCapacitor({ verification }));

    expect(snapshot.evidence.integrity).toBe(integrity);
  },
);

test("an anonymous App User ID is the anonymous subject, and a user's is that user", async () => {
  const anonymous = await read(fakeRevenueCatCapacitor());
  const identified = await read(fakeRevenueCatCapacitor({ appUserID: USER }));

  expect(anonymous.identity).toEqual({ id: null, key: "$RCAnonymousID:1" });
  expect(identified.identity).toEqual({ id: USER, key: USER });
});

test("refresh invalidates RevenueCat's cache before it reads, and a normal read never does", async () => {
  const fake = fakeRevenueCatCapacitor();
  const session = open(fake);

  await session.read({ mode: "normal", signal });
  expect(fake.calls).not.toContain("invalidateCustomerInfoCache");

  fake.calls.length = 0;
  await session.read({ mode: "refresh", signal });
  expect(fake.calls[0]).toBe("invalidateCustomerInfoCache");
  expect(fake.calls.indexOf("getCustomerInfo")).toBeGreaterThan(0);
});

test("a user switched during a read fails the read as a mismatch", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });

  const sdk = {
    ...fake.sdk,
    getCustomerInfo: async () => {
      const result = await fake.sdk.getCustomerInfo();

      await fake.sdk.logIn({ appUserID: "intruder" });

      return result;
    },
  };

  const session = open({ sdk });

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("switching to a user logs in once, and not again for the current user", async () => {
  const fake = fakeRevenueCatCapacitor();
  const session = open(fake);

  await session.identity?.(USER, { signal });
  await session.identity?.(USER, { signal });

  expect(fake.calls.filter((call) => call.startsWith("logIn"))).toEqual([
    `logIn ${USER}`,
  ]);
});

test("switching between users logs in directly, without logging out", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });

  await open(fake).identity?.("user_43", { signal });

  expect(fake.calls).toContain("logIn user_43");
  expect(fake.calls).not.toContain("logOut");
});

test("switching to anonymous logs out a user, and does nothing for an anonymous one", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });
  const session = open(fake);

  await session.identity?.(null, { signal });
  await session.identity?.(null, { signal });

  expect(fake.calls.filter((call) => call === "logOut")).toHaveLength(1);
  expect(fake.state.anonymous).toBe(true);
});

test("the update listener asks Perk to read again, and disposal removes that session's listener only", async () => {
  const fake = fakeRevenueCatCapacitor();
  const first = vi.fn();
  const second = vi.fn();

  const firstSession = open(fake, first);

  open(fake, second);
  fake.emitCustomerInfo();
  firstSession.dispose();
  fake.emitCustomerInfo();

  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledTimes(2);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(1));
});

test("a dispose before the listener's id arrives removes the listener once it does", async () => {
  const fake = fakeRevenueCatCapacitor();

  open(fake).dispose();

  expect(fake.listeners.size).toBe(1);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(0));
});

test("a registration or a removal the plugin rejects, as it does on the web, surfaces nowhere and leaves reads working", async () => {
  const fake = fakeRevenueCatCapacitor({ appUserID: USER });

  const unregistered = open({
    sdk: {
      ...fake.sdk,
      addCustomerInfoUpdateListener: async () => {
        throw new Error("Not supported on web.");
      },
    },
  });

  const unremovable = open({
    sdk: {
      ...fake.sdk,
      removeCustomerInfoUpdateListener: async () => {
        throw new Error("Not supported on web.");
      },
    },
  });

  await settle();
  await expect(
    unregistered.read({ mode: "normal", signal }),
  ).resolves.toMatchObject({ identity: { id: USER } });
  unregistered.dispose();
  unremovable.dispose();
  await settle();
});

test("a purchase completed elsewhere reaches Perk through the listener, and no purchase, restore, sync or offering API is called", async () => {
  const fake = fakeRevenueCatCapacitor();

  const perk = new Perk({
    adapter: revenuecatCapacitor({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: USER });
  expect(perk.entitlement("premium").get()).toBe("denied");

  fake.grant(USER, "premium");
  fake.emitCustomerInfo();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );

  await perk.refresh();
  await perk.identity(null);
  await perk.identity("user_43");
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(0));
});
