import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeStripe } from "src/fakeStripe.fixture";
import { stripe } from "src/stripe";

const CUSTOMER = "cus_123";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(entitlements\.features|customers|subscriptions|checkout|paymentIntents)\./;

const open = (fake: ReturnType<typeof fakeStripe>, now = Date.now) =>
  stripe({ sdk: fake.sdk, customer: CUSTOMER }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = fakeStripe();

  stripe({ sdk: fake.sdk, customer: CUSTOMER });

  expect(fake.calls).toEqual([]);
});

test("a lookup key among the customer's active entitlements is granted with its record, and any other key is denied", async () => {
  const fake = fakeStripe();

  fake.grant(CUSTOMER, "premium");
  fake.grant("cus_other", "exports");

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      id: "ent_1",
      object: "entitlements.active_entitlement",
      feature: "feat_premium",
      livemode: false,
      lookup_key: "premium",
    },
    recheckAt: null,
  });

  for (const key of ["exports", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("every page of active entitlements is read, and the native snapshot is the whole list", async () => {
  const fake = fakeStripe();

  for (let index = 1; index <= 150; index += 1) {
    fake.grant(CUSTOMER, `feature_${index}`);
  }

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(fake.calls).toEqual(["page 1", "page 2"]);
  expect(snapshot.entitlement("feature_150").access).toBe("granted");
  expect(snapshot.native).toHaveLength(150);
});

test("an aborted read stops paging", async () => {
  const fake = fakeStripe();
  const controller = new AbortController();

  for (let index = 1; index <= 150; index += 1) {
    fake.grant(CUSTOMER, `feature_${index}`);
  }

  controller.abort();

  await expect(
    open(fake).read({ mode: "normal", signal: controller.signal }),
  ).rejects.toThrow();
  expect(fake.calls).toEqual(["page 1"]);
});

test("the customer is the fixed subject, and the session cannot switch it", async () => {
  const session = open(fakeStripe());

  expect(session.identity).toBeUndefined();
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: CUSTOMER,
    key: CUSTOMER,
  });
});

test("every read is a network answer, revalidated when it arrived by Perk's clock", async () => {
  const snapshot = await open(fakeStripe(), () => 1_000).read({
    mode: "normal",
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
  const fake = fakeStripe();

  fake.grant(CUSTOMER, "premium");

  const perk = new Perk({
    adapter: stripe({ sdk: fake.sdk, customer: CUSTOMER }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");

  await perk.refresh();
  await expect(perk.identity("cus_456")).rejects.toMatchObject({
    code: "UNSUPPORTED",
  });
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
});
