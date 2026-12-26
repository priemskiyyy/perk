import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeStiggNode } from "src/fakeStiggNode.fixture";
import { stiggNode } from "src/stiggNode";

const CUSTOMER = "customer-123";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(provision|updateSubscription|cancelSubscription|report|grant|consume)/;

const open = (fake: ReturnType<typeof fakeStiggNode>) =>
  stiggNode({ sdk: fake.sdk, customer: CUSTOMER }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now: Date.now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = fakeStiggNode();

  stiggNode({ sdk: fake.sdk, customer: CUSTOMER });

  expect(fake.calls).toEqual([]);
});

test("each requested feature is one boolean read for the customer", async () => {
  const fake = fakeStiggNode();

  await open(fake).read({ mode: "normal", signal });

  expect(fake.calls).toEqual([
    `getBooleanEntitlement ${CUSTOMER} premium`,
    `getBooleanEntitlement ${CUSTOMER} exports`,
  ]);
});

test("a feature Stigg grants is granted and one it denies is denied, each with Stigg's answer", async () => {
  const fake = fakeStiggNode();

  fake.grant(CUSTOMER, "premium");

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { type: "BOOLEAN", hasAccess: true, isFallback: false },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toEqual({
    access: "denied",
    native: {
      type: "BOOLEAN",
      hasAccess: false,
      isFallback: false,
      accessDeniedReason: "NoFeatureEntitlementInSubscription",
    },
    recheckAt: null,
  });
  expect(snapshot.native).toEqual({
    premium: snapshot.entitlement("premium").native,
    exports: snapshot.entitlement("exports").native,
  });
});

test("a fallback answer is unknown, whether the fallback grants access or not", async () => {
  const fake = fakeStiggNode();

  fake.grant(CUSTOMER, "premium");
  fake.state.reachable = false;
  fake.state.fallbacks.set("premium", true);

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toMatchObject({
    access: "unknown",
    native: { hasAccess: true, isFallback: true },
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "unknown",
    native: { hasAccess: false, isFallback: true },
  });
});

test("a key the session was not opened with is unknown, not denied", async () => {
  const snapshot = await open(fakeStiggNode()).read({ mode: "normal", signal });

  for (const key of ["ai", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "unknown",
      native: null,
      recheckAt: null,
    });
  }
});

test("the customer is the fixed subject, and nothing proves where Stigg's answer came from", async () => {
  const session = open(fakeStiggNode());
  const snapshot = await session.read({ mode: "refresh", signal });

  expect(session.identity).toBeUndefined();
  expect(snapshot.identity).toEqual({ id: CUSTOMER, key: CUSTOMER });
  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  });
});

test("one Perk per request reads the customer, and no provisioning, usage or credit API is ever called", async () => {
  const fake = fakeStiggNode();

  fake.grant(CUSTOMER, "premium");

  const perk = new Perk({
    adapter: stiggNode({ sdk: fake.sdk, customer: CUSTOMER }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");

  await perk.refresh();
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
});
