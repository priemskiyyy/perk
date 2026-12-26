import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeSalable } from "src/fakeSalable.fixture";
import { salable } from "src/salable";
import type { SalableLike } from "src/types/SalableLike";

const GRANTEE = "user_42";
const signal = new AbortController().signal;

const open = (sdk: SalableLike, now = Date.now) =>
  salable({ sdk, grantee: GRANTEE }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now,
  });

const answer = (body: unknown): SalableLike => ({
  api: {
    entitlements: { check: { get: async () => Object(body) } },
  },
});

test("creating the adapter calls nothing on the client", () => {
  const { sdk, calls } = fakeSalable();

  salable({ sdk, grantee: GRANTEE });

  expect(calls).toEqual([]);
});

test("an entitlement on Salable's list is granted until its expiry, and any other key is denied", async () => {
  const premium = {
    type: "entitlement",
    value: "premium",
    expiryDate: "2027-01-01T00:00:00.000Z",
  };

  const { sdk, calls } = fakeSalable({ [GRANTEE]: [premium] });
  const snapshot = await open(sdk).read({ mode: "normal", signal });

  expect(calls).toEqual([{ granteeId: GRANTEE }]);
  expect(snapshot.identity).toEqual({ id: GRANTEE, key: GRANTEE });
  expect(snapshot.native).toEqual([premium]);
  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: premium,
    recheckAt: Date.UTC(2027, 0, 1),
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
  ["no expiry", {}],
  ["an empty one", { expiryDate: null }],
  ["one that is no date", { expiryDate: "soon" }],
])(
  "an entitlement with %s is granted without a time to look again",
  async (_, expiry) => {
    const { sdk } = fakeSalable({
      [GRANTEE]: [{ type: "entitlement", value: "premium", ...expiry }],
    });

    const snapshot = await open(sdk).read({ mode: "normal", signal });

    expect(snapshot.entitlement("premium")).toMatchObject({
      access: "granted",
      recheckAt: null,
    });
  },
);

test("a meter or a token is no entitlement, and one of the same name beside it still is", async () => {
  const { sdk } = fakeSalable({
    [GRANTEE]: [
      { type: "meter", value: "exports" },
      { type: "token", value: "premium" },
      { type: "entitlement", value: "premium" },
    ],
  });

  const snapshot = await open(sdk).read({ mode: "normal", signal });

  expect(snapshot.entitlement("exports")).toEqual({
    access: "unknown",
    native: { type: "meter", value: "exports" },
    recheckAt: null,
  });
  expect(snapshot.entitlement("premium").access).toBe("granted");
});

test("an owner narrows the question", async () => {
  const { sdk, calls } = fakeSalable({
    [GRANTEE]: [{ type: "entitlement", value: "premium" }],
    [`${GRANTEE}@team_1`]: [],
  });

  const perk = new Perk({
    adapter: salable({ sdk, grantee: GRANTEE, owner: "team_1" }),
    schema: { premium: entitlement() },
  });

  await perk.start();
  expect(calls).toEqual([{ granteeId: GRANTEE, owner: "team_1" }]);
  expect(perk.entitlement("premium").get()).toBe("denied");
  perk.dispose();
});

test("the answer comes from the network, with a signature that nobody checked", async () => {
  const { evidence } = await open(
    fakeSalable({ [GRANTEE]: [] }).sdk,
    () => 1_000,
  ).read({
    mode: "normal",
    signal,
  });

  expect(evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: 1_000,
    integrity: "unverified",
  });
});

test.each([
  ["nothing", undefined],
  ["no data", {}],
  ["no list", { data: {} }],
  ["null for a list", { data: { entitlements: null } }],
])("an answer that holds %s denies nobody", async (_, body) => {
  await expect(
    open(answer(body)).read({ mode: "normal", signal }),
  ).rejects.toMatchObject({
    code: "READ_FAILED",
    message: "Salable's answer holds no list of entitlements.",
  });
});

test("a grantee that Salable does not know is unknown, never denied", async () => {
  const perk = new Perk({
    adapter: salable({ sdk: fakeSalable().sdk, grantee: GRANTEE }),
    schema: { premium: entitlement() },
  });

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});
