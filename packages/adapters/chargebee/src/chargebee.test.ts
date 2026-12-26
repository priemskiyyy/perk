import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { chargebee } from "src/chargebee";
import { fakeChargebee } from "src/fakeChargebee.fixture";

const CUSTOMER = "cust_123";
const signal = new AbortController().signal;
const FORBIDDEN = /^(customer|subscription|hostedPage|invoice)\./;

const open = (fake: ReturnType<typeof fakeChargebee>, now = Date.now) =>
  chargebee({ sdk: fake.sdk, customer: CUSTOMER }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = fakeChargebee();

  chargebee({ sdk: fake.sdk, customer: CUSTOMER });

  expect(fake.calls).toEqual([]);
});

test("an enabled feature is granted and a disabled or absent one is denied, each with its own record", async () => {
  const fake = fakeChargebee();

  fake.grant(CUSTOMER, {
    feature_id: "premium",
    is_enabled: true,
    value: "true",
    name: "Available",
  });
  fake.grant(CUSTOMER, { feature_id: "exports", is_enabled: false });
  fake.grant(CUSTOMER, { is_enabled: true });

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      customer_id: CUSTOMER,
      feature_id: "premium",
      is_enabled: true,
      value: "true",
      name: "Available",
    },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { feature_id: "exports", is_enabled: false },
  });

  for (const key of ["ai", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("reads ask for Chargebee's consolidated view and follow next_offset to the last page", async () => {
  const fake = fakeChargebee();

  for (let index = 1; index <= 150; index += 1) {
    fake.grant(CUSTOMER, { feature_id: `feature_${index}`, is_enabled: true });
  }

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(fake.calls).toEqual([
    `entitlementsForCustomer ${CUSTOMER} start consolidated`,
    `entitlementsForCustomer ${CUSTOMER} 100 consolidated`,
  ]);
  expect(snapshot.entitlement("feature_150").access).toBe("granted");
  expect(snapshot.native).toHaveLength(150);
});

test("an aborted read stops paging", async () => {
  const fake = fakeChargebee();
  const controller = new AbortController();

  controller.abort();

  await expect(
    open(fake).read({ mode: "normal", signal: controller.signal }),
  ).rejects.toThrow();
  expect(fake.calls).toEqual([]);
});

test("the customer is the fixed subject, and the session cannot switch it", async () => {
  const session = open(fakeChargebee());

  expect(session.identity).toBeUndefined();
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: CUSTOMER,
    key: CUSTOMER,
  });
});

test("every read is a network answer, revalidated when it arrived by Perk's clock", async () => {
  const snapshot = await open(fakeChargebee(), () => 1_000).read({
    mode: "refresh",
    signal,
  });

  expect(snapshot.evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: 1_000,
    integrity: "unknown",
  });
});

test("one Perk per request reads the customer, and no billing API is ever called", async () => {
  const fake = fakeChargebee();

  fake.grant(CUSTOMER, { feature_id: "premium", is_enabled: true });

  const perk = new Perk({
    adapter: chargebee({ sdk: fake.sdk, customer: CUSTOMER }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");

  await perk.refresh();
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
});
