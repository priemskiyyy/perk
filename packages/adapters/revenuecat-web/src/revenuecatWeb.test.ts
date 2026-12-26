import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeRevenueCatWeb } from "src/fakeRevenueCatWeb.fixture";
import { revenuecatWeb } from "src/revenuecatWeb";

const USER = "user_42";
const signal = new AbortController().signal;
const FORBIDDEN = /^(identifyUser|purchase|present|getOfferings)/;

const open = (fake: ReturnType<typeof fakeRevenueCatWeb>) =>
  revenuecatWeb({ sdk: fake.sdk }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now: Date.now,
  });

const read = async (
  fake: ReturnType<typeof fakeRevenueCatWeb>,
  mode: "normal" | "refresh" = "normal",
) => open(fake).read({ mode, signal });

test("creating and opening the adapter call nothing on the SDK", () => {
  const fake = fakeRevenueCatWeb();

  open(fake).dispose();

  expect(fake.calls).toEqual([]);
});

test("an entitlement is granted while CustomerInfo lists it active, and denied otherwise, with its own record either way", async () => {
  const fake = fakeRevenueCatWeb({ appUserId: USER });

  fake.grant(USER, "premium");
  fake.grant(USER, "exports", {
    isActive: false,
    expirationDate: new Date(5),
  });

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      identifier: "premium",
      willRenew: true,
      isActive: true,
      expirationDate: null,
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
  const snapshot = await read(fakeRevenueCatWeb());

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("an active entitlement's expiry is its recheck hint, and lifetime access or an invalid date has none", async () => {
  const fake = fakeRevenueCatWeb({ appUserId: USER });

  fake.grant(USER, "premium", {
    isActive: true,
    expirationDate: new Date(1_000),
  });
  fake.grant(USER, "exports");
  fake.grant(USER, "ai", {
    isActive: true,
    expirationDate: new Date(Number.NaN),
  });

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium").recheckAt).toBe(1_000);
  expect(snapshot.entitlement("exports").recheckAt).toBeNull();
  expect(snapshot.entitlement("ai").recheckAt).toBeNull();
});

test("the request date is when the snapshot was issued; the source, integrity and revalidation stay unproven", async () => {
  const snapshot = await read(
    fakeRevenueCatWeb({ requestDate: new Date("2026-09-24T12:00:00.000Z") }),
    "refresh",
  );

  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: Date.UTC(2026, 8, 24, 12),
    revalidatedAt: null,
    integrity: "unknown",
  });
  expect(
    (await read(fakeRevenueCatWeb({ requestDate: new Date(Number.NaN) })))
      .evidence.issuedAt,
  ).toBeNull();
});

test("an anonymous App User ID is the anonymous subject, and a user's is that user", async () => {
  const anonymous = await read(fakeRevenueCatWeb());
  const identified = await read(fakeRevenueCatWeb({ appUserId: USER }));

  expect(anonymous.identity).toEqual({ id: null, key: "$RCAnonymousID:1" });
  expect(identified.identity).toEqual({ id: USER, key: USER });
});

test("refresh reads CustomerInfo like a normal read, because purchases-js keeps no cache of it", async () => {
  const fake = fakeRevenueCatWeb();
  const session = open(fake);

  await session.read({ mode: "normal", signal });

  const normal = [...fake.calls];

  fake.calls.length = 0;
  await session.read({ mode: "refresh", signal });

  expect(fake.calls).toEqual(normal);
  expect(fake.calls.filter((call) => call === "getCustomerInfo")).toHaveLength(
    1,
  );
});

test("a user switched during a read fails the read as a mismatch", async () => {
  const fake = fakeRevenueCatWeb({ appUserId: USER });

  const sdk = {
    ...fake.sdk,
    getSharedInstance: () => ({
      ...fake.instance,
      getCustomerInfo: async () => {
        const customerInfo = await fake.instance.getCustomerInfo();

        await fake.instance.changeUser("intruder");

        return customerInfo;
      },
    }),
  };

  const session = revenuecatWeb({ sdk }).open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("Purchases configured again for another user during a read fails the read as a mismatch", async () => {
  const fake = fakeRevenueCatWeb({ appUserId: USER });
  const other = fakeRevenueCatWeb({ appUserId: "user_43" });

  let shared = fake.instance;

  const session = revenuecatWeb({
    sdk: { ...fake.sdk, getSharedInstance: () => shared },
  }).open({ keys: [], invalidate: () => {}, now: Date.now });

  shared = {
    ...fake.instance,
    getCustomerInfo: async () => {
      const customerInfo = await fake.instance.getCustomerInfo();

      shared = other.instance;

      return customerInfo;
    },
  };

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("switching to a user changes the user once, and not again for the current user", async () => {
  const fake = fakeRevenueCatWeb();
  const session = open(fake);

  await session.identity?.(USER, { signal });
  await session.identity?.(USER, { signal });

  expect(fake.calls.filter((call) => call.startsWith("changeUser"))).toEqual([
    `changeUser ${USER}`,
  ]);
});

test("switching to anonymous changes a user to a new anonymous App User ID, and leaves an anonymous one alone", async () => {
  const fake = fakeRevenueCatWeb({ appUserId: USER });
  const session = open(fake);

  await session.identity?.(null, { signal });
  await session.identity?.(null, { signal });

  expect(fake.calls.filter((call) => call.startsWith("changeUser"))).toEqual([
    "changeUser $RCAnonymousID:2",
  ]);
  expect(fake.state.appUserId).toBe("$RCAnonymousID:2");
});

test("a purchase completed elsewhere reaches Perk on refresh, and no purchase, paywall or offering API is called", async () => {
  const fake = fakeRevenueCatWeb();

  const perk = new Perk({
    adapter: revenuecatWeb({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: USER });
  expect(perk.entitlement("premium").get()).toBe("denied");

  fake.grant(USER, "premium");
  await perk.refresh();
  expect(perk.entitlement("premium").get()).toBe("granted");

  await perk.identity(null);
  expect(perk.entitlement("premium").get()).toBe("denied");

  await perk.identity(USER);
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
});
