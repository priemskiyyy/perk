import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeRecurly } from "src/fakeRecurly.fixture";
import { recurly } from "src/recurly";

const ACCOUNT = "code-user_42";
const signal = new AbortController().signal;

const open = (fake: ReturnType<typeof fakeRecurly>, now = Date.now) =>
  recurly({ sdk: fake.sdk, account: ACCOUNT }).open({
    keys: ["premium", "exports"],
    invalidate: () => {},
    now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = fakeRecurly();

  recurly({ sdk: fake.sdk, account: ACCOUNT });

  expect(fake.calls).toEqual([]);
});

test("a permission that the account has is granted with its record, and any other key is denied", async () => {
  const fake = fakeRecurly();

  fake.grant(ACCOUNT, "premium");
  fake.grant("code-other", "exports");

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.identity).toEqual({ id: ACCOUNT, key: ACCOUNT });
  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      object: "entitlement",
      customerPermission: { code: "premium" },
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

test("every page is read, and the native snapshot is the whole list", async () => {
  const fake = fakeRecurly();

  for (let index = 1; index <= 25; index += 1) {
    fake.grant(ACCOUNT, `feature_${index}`);
  }

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(fake.calls).toEqual([`${ACCOUNT} page 1`, `${ACCOUNT} page 2`]);
  expect(snapshot.entitlement("feature_25").access).toBe("granted");
  expect(snapshot.native).toHaveLength(25);
});

test("a read that nobody waits for stops paging", async () => {
  const fake = fakeRecurly();
  const controller = new AbortController();

  for (let index = 1; index <= 25; index += 1) {
    fake.grant(ACCOUNT, `feature_${index}`);
  }

  controller.abort();

  await expect(
    open(fake).read({ mode: "normal", signal: controller.signal }),
  ).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(fake.calls).toEqual([`${ACCOUNT} page 1`]);
});

test("the answer comes from the network, at the time of the read", async () => {
  const { evidence } = await open(fakeRecurly(), () => 1_000).read({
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

test("an outage is unknown, never denied", async () => {
  const perk = new Perk({
    adapter: recurly({
      sdk: {
        listEntitlements: () => {
          throw new Error("Recurly is down.");
        },
      },
      account: ACCOUNT,
    }),
    schema: { premium: entitlement() },
  });

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});
