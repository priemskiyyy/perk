import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeKinde } from "src/fakeKinde.fixture";
import { kinde } from "src/kinde";
import type { KindeLike } from "src/types/KindeLike";

const signal = new AbortController().signal;

const open = (sdk: KindeLike, now = Date.now) =>
  kinde({ sdk }).open({
    keys: ["sso", "exports"],
    invalidate: () => {},
    now,
  });

const createPerk = (sdk: KindeLike) =>
  new Perk({
    adapter: kinde({ sdk }),
    schema: { sso: entitlement(), exports: limit() },
  });

test("creating the adapter calls nothing on Kinde", () => {
  const { sdk, calls } = fakeKinde();

  kinde({ sdk });

  expect(calls).toEqual([]);
});

test("a feature on Kinde's list is granted with its records, and any other one is denied", async () => {
  const { sdk, calls } = fakeKinde({ org_1: [{ featureKey: "sso" }] });

  const snapshot = await open(sdk).read({ mode: "normal", signal });

  expect(calls).toEqual(["getEntitlements"]);
  expect(snapshot.identity).toEqual({ id: "kp_ada", key: "kp_ada/org_1" });
  expect(snapshot.entitlement("sso")).toEqual({
    access: "granted",
    native: [{ featureKey: "sso" }],
    recheckAt: null,
    limit: null,
  });

  for (const key of ["exports", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test.each([
  ["one price says how many", [50], 50],
  ["the highest of several prices counts", [50, 200, 100], 200],
  ["none is an amount, too", [0], 0],
  ["a price without an amount leaves it open", [null], "unknown"],
  ["so does one beside others that have one", [50, null], "unknown"],
])("%s", async (_, amounts, expected) => {
  const { sdk } = fakeKinde({
    org_1: amounts.map((entitlementLimitMax) => ({
      featureKey: "exports",
      entitlementLimitMax,
    })),
  });

  const perk = createPerk(sdk);

  await perk.start();
  expect(perk.limit("exports").get()).toBe(expected);
  perk.dispose();
});

test("while nobody is signed in everything is unknown, and Kinde is not asked", async () => {
  const { sdk, calls, state } = fakeKinde({ org_1: [{ featureKey: "sso" }] });

  state.session = null;

  const perk = createPerk(sdk);

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("sso").get()).toBe("unknown");
  expect(perk.limit("exports").get()).toBe("unknown");
  expect(calls).toEqual([]);
  perk.dispose();
});

test.each([
  ["another user", { user: "kp_bob", organization: "org_1" }],
  ["another organization", { user: "kp_ada", organization: "org_2" }],
  ["nobody", null],
])("pages that %s finishes belong to no one", async (_, session) => {
  const { sdk, state } = fakeKinde({ org_1: [{ featureKey: "sso" }] });

  state.whileAsking = () => {
    state.session = session;
  };

  await expect(
    open(sdk).read({ mode: "normal", signal }),
  ).rejects.toMatchObject({ code: "READ_FAILED" });
});

test("an answer that names no organization is none", async () => {
  const { sdk } = fakeKinde();

  await expect(
    open({ ...sdk, getEntitlements: async () => ({ entitlements: [] }) }).read({
      mode: "normal",
      signal,
    }),
  ).rejects.toMatchObject({
    code: "READ_FAILED",
    message: "Kinde's answer names no organization.",
  });
});

test("the answer comes from the network, at the time of the read", async () => {
  const { evidence } = await open(fakeKinde().sdk, () => 1_000).read({
    mode: "normal",
    signal,
  });

  expect(evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: 1_000,
    integrity: "unknown",
  });
});

test("another organization in the same Perk is refused, and never shown with the first one's access", async () => {
  const { sdk, state } = fakeKinde({
    org_1: [{ featureKey: "sso" }],
    org_2: [],
  });

  const perk = createPerk(sdk);

  await perk.start();
  expect(perk.entitlement("sso").get()).toBe("granted");

  state.session = { user: "kp_ada", organization: "org_2" };

  await expect(perk.refresh()).rejects.toMatchObject({
    code: "IDENTITY_MISMATCH",
  });
  expect(perk.entitlement("sso").get()).toBe("unknown");
  perk.dispose();
});

test("an outage keeps what was known, and is unknown before that, never denied", async () => {
  const { sdk } = fakeKinde({ org_1: [{ featureKey: "sso" }] });
  const network = { isDown: true };

  const perk = createPerk({
    ...sdk,
    getEntitlements: async () => {
      if (network.isDown) {
        throw new Error("API request failed with status 503");
      }

      return sdk.getEntitlements();
    },
  });

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("sso").get()).toBe("unknown");

  network.isDown = false;
  await perk.refresh();
  expect(perk.entitlement("sso").get()).toBe("granted");

  network.isDown = true;
  await expect(perk.refresh()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("sso").get()).toBe("granted");
  perk.dispose();
});
