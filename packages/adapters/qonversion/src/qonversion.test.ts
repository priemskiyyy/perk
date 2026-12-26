import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeQonversion } from "src/fakeQonversion.fixture";
import { qonversion } from "src/qonversion";

const USER = "user_42";
const DEVICE = "QON_device_1";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(purchase|updatePurchase|restore|sync|setEntitlementsUpdateListener|setDeferredPurchasesListener)/;

const open = (fake: ReturnType<typeof fakeQonversion>) =>
  qonversion({ sdk: fake.sdk }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now: Date.now,
  });

const read = async (
  fake: ReturnType<typeof fakeQonversion>,
  mode: "normal" | "refresh" = "normal",
) => open(fake).read({ mode, signal });

test("creating the adapter calls nothing on the SDK", () => {
  const fake = fakeQonversion();

  qonversion({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
});

test("an active entitlement grants it, and an inactive or absent one denies it, with its own record either way", async () => {
  const fake = fakeQonversion();

  fake.grant(DEVICE, "premium");
  fake.grant(DEVICE, "exports", { isActive: false });

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { id: "premium", isActive: true, renewState: "will_renew" },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { id: "exports", isActive: false },
    recheckAt: null,
  });
  expect(snapshot.entitlement("ai")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("names like constructor and __proto__ are denied, not found on Object.prototype", async () => {
  const snapshot = await read(fakeQonversion());

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("an active entitlement's expiry is its recheck hint, and lifetime or inactive access has none", async () => {
  const fake = fakeQonversion();
  const expirationDate = new Date("2026-10-24T12:00:00.000Z");

  fake.grant(DEVICE, "premium", { expirationDate });
  fake.grant(DEVICE, "lifetime");
  fake.grant(DEVICE, "exports", { isActive: false, expirationDate });

  const snapshot = await read(fake);

  expect(snapshot.entitlement("premium").recheckAt).toBe(
    expirationDate.getTime(),
  );
  expect(snapshot.entitlement("lifetime").recheckAt).toBeNull();
  expect(snapshot.entitlement("exports").recheckAt).toBeNull();
});

test("the device's Qonversion user is the anonymous subject, and an identified user is keyed by its identity", async () => {
  const fake = fakeQonversion();
  const session = open(fake);

  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: DEVICE,
  });

  await session.identity?.(USER, { signal });

  expect(fake.state.qonversionId).toBe(DEVICE);
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: USER,
    key: USER,
  });
});

test("a user switched during a read fails the read as a mismatch", async () => {
  const fake = fakeQonversion();

  const sdk = {
    ...fake.sdk,
    checkEntitlements: async () => {
      const entitlements = await fake.sdk.checkEntitlements();

      await fake.sdk.identify("intruder");

      return entitlements;
    },
  };

  const session = qonversion({ sdk }).open({
    keys: [],
    invalidate: () => {},
    now: Date.now,
  });

  await expect(session.read({ mode: "normal", signal })).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
});

test("Qonversion proves nothing about where entitlements came from, and refresh reads like a normal read", async () => {
  const fake = fakeQonversion();
  const session = open(fake);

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

test("switching to the current user identifies once, and switching between users identifies directly", async () => {
  const fake = fakeQonversion();
  const session = open(fake);

  await session.identity?.(USER, { signal });
  await session.identity?.(USER, { signal });
  await session.identity?.("user_43", { signal });

  expect(fake.calls.filter((call) => /^(identify|logout)/.test(call))).toEqual([
    `identify ${USER}`,
    "identify user_43",
  ]);
});

test("switching to anonymous logs out an identified user once, and never an anonymous one", async () => {
  const fake = fakeQonversion();
  const session = open(fake);

  await session.identity?.(null, { signal });
  await session.identity?.(USER, { signal });
  await session.identity?.(null, { signal });
  await session.identity?.(null, { signal });

  expect(fake.calls.filter((call) => call === "logout")).toHaveLength(1);
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: DEVICE,
  });
});

test("a purchase completed elsewhere reaches Perk on refresh, and no purchase, restore, sync or listener API is called", async () => {
  const fake = fakeQonversion();

  const perk = new Perk({
    adapter: qonversion({ sdk: fake.sdk }),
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
