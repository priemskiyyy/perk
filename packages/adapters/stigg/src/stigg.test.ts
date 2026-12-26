import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { fakeStigg } from "src/fakeStigg.fixture";
import { stigg } from "src/stigg";

const CUSTOMER = "customer-123";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(applySubscription|getPaywall|getCheckoutState|createPaymentSession|waitForCheckoutCompleted|saveAutomaticRechargeConfiguration)/;

const open = (fake: ReturnType<typeof fakeStigg>, invalidate = () => {}) =>
  stigg({ sdk: fake.sdk }).open({
    keys: ["premium", "exports"],
    invalidate,
    now: Date.now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = fakeStigg();

  stigg({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});

test("for the customer Perk set, a granted feature is granted and one Stigg denies is denied, each with Stigg's answer", async () => {
  const fake = fakeStigg();
  const session = open(fake);

  fake.grant(CUSTOMER, "premium");
  await session.identity?.(CUSTOMER, { signal });

  const snapshot = await session.read({ mode: "normal", signal });

  expect(snapshot.identity).toEqual({ id: CUSTOMER, key: CUSTOMER });
  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { type: "BOOLEAN", hasAccess: true, isFallback: false },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { hasAccess: false, isFallback: false },
  });
  expect(snapshot.native).toEqual({
    premium: snapshot.entitlement("premium").native,
    exports: snapshot.entitlement("exports").native,
  });
});

test("a fallback answer is unknown, never denied", async () => {
  const fake = fakeStigg();
  const session = open(fake);

  await session.identity?.(CUSTOMER, { signal });
  fake.state.reachable = false;

  const snapshot = await session.read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toMatchObject({
    access: "unknown",
    native: { isFallback: true },
  });
});

test("without a customer the subject is the one anonymous subject, and every feature is Stigg's fallback, so unknown", async () => {
  const snapshot = await open(fakeStigg()).read({ mode: "normal", signal });

  expect(snapshot.identity).toEqual({ id: null, key: "stigg:no-customer" });

  for (const key of ["premium", "exports", "constructor"]) {
    expect(snapshot.entitlement(key).access).toBe("unknown");
  }
});

test("a customer that Perk did not set fails the read as a mismatch", async () => {
  const fake = fakeStigg({ customerId: CUSTOMER });

  await expect(
    open(fake).read({ mode: "normal", signal }),
  ).rejects.toMatchObject({ code: "IDENTITY_MISMATCH" });
  expect(fake.calls).toEqual(["addListener entitlementsUpdated"]);
});

test("switching sets the customer, again for the current one, and null clears it", async () => {
  const fake = fakeStigg();
  const session = open(fake);

  await session.identity?.(CUSTOMER, { signal });
  await session.identity?.(CUSTOMER, { signal });
  await session.identity?.(null, { signal });

  expect(
    fake.calls.filter((call) => /^(setCustomerId|clearCustomer)/.test(call)),
  ).toEqual([
    `setCustomerId ${CUSTOMER}`,
    `setCustomerId ${CUSTOMER}`,
    "clearCustomer",
  ]);
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: "stigg:no-customer",
  });
});

test("refresh reloads Stigg's entitlements before reading, and a normal read never does", async () => {
  const fake = fakeStigg();
  const session = open(fake);

  await session.read({ mode: "normal", signal });
  expect(fake.calls).not.toContain("refresh");

  fake.calls.length = 0;
  await session.read({ mode: "refresh", signal });
  expect(fake.calls[0]).toBe("refresh");
});

test("nothing proves where Stigg's answer came from, even after a refresh", async () => {
  const snapshot = await open(fakeStigg()).read({ mode: "refresh", signal });

  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  });
});

test("an entitlements update asks Perk to read again, and disposal removes that session's listener only", () => {
  const fake = fakeStigg();
  const first = vi.fn();
  const second = vi.fn();

  const firstSession = open(fake, first);

  open(fake, second);
  fake.emitEntitlementsUpdated();
  firstSession.dispose();
  fake.emitEntitlementsUpdated();

  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledTimes(2);
  expect(fake.listeners.size).toBe(1);
});

test("a subscription changed elsewhere reaches Perk, and no checkout, paywall or subscription API is called", async () => {
  const fake = fakeStigg();

  const perk = new Perk({
    adapter: stigg({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: CUSTOMER });
  expect(perk.entitlement("premium").get()).toBe("denied");

  fake.grant(CUSTOMER, "premium");
  fake.emitEntitlementsUpdated();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );

  await perk.refresh();
  await perk.identity(null);
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});
