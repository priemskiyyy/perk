import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeOpenMeter } from "src/fakeOpenMeter.fixture";
import { openmeter } from "src/openmeter";

const signal = new AbortController().signal;

const create = () =>
  fakeOpenMeter({
    ada: {
      premium: { hasAccess: true },
      sso: { hasAccess: false },
      exports: { hasAccess: true, totalAvailableGrantAmount: 100, usage: 5 },
      seats: { hasAccess: false, totalAvailableGrantAmount: 3, usage: 3 },
    },
  });

const open = (
  fake: ReturnType<typeof fakeOpenMeter>,
  { customer = "ada", now = Date.now } = {},
) =>
  openmeter({ sdk: fake.sdk, customer }).open({
    keys: ["premium"],
    invalidate: () => {},
    now,
  });

test("creating the adapter calls nothing on the client", () => {
  const fake = create();

  openmeter({ sdk: fake.sdk, customer: "ada" });

  expect(fake.calls).toEqual([]);
});

test("OpenMeter decides, and a feature that it does not name is denied", async () => {
  const fake = create();

  const { entitlement: find, identity } = await open(fake).read({
    mode: "normal",
    signal,
  });

  expect(identity).toEqual({ id: "ada", key: "ada" });
  expect(find("premium")).toEqual({
    access: "granted",
    native: { hasAccess: true },
    recheckAt: null,
    limit: null,
  });
  expect(find("sso")).toMatchObject({ access: "denied" });

  for (const key of ["other", "constructor", "__proto__"]) {
    expect(find(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }

  expect(fake.calls).toEqual(["getAccess ada"]);
});

test("a limit is what was granted, 0 once it is used up, and unknown without an amount", async () => {
  const perk = new Perk({
    adapter: openmeter({ sdk: create().sdk, customer: "ada" }),
    schema: {
      exports: limit(),
      seats: limit(),
      others: limit({ key: "premium" }),
      premium: entitlement(),
    },
  });

  await perk.start();

  expect(perk.limit("exports").get()).toBe(100);
  expect(perk.limit("seats").get()).toBe(0);
  expect(perk.limit("seats").native.get()).toMatchObject({ usage: 3 });
  expect(perk.limit("others").get()).toBe("unknown");
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();
});

test("the answer comes from the network, at the time of the read", async () => {
  const { evidence } = await open(create(), { now: () => 1_000 }).read({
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

test("no answer is unknown, never denied, and an aborted read is given up", async () => {
  const perk = new Perk({
    adapter: openmeter({ sdk: create().sdk, customer: "stranger" }),
    schema: { premium: entitlement() },
  });

  await expect(perk.start()).rejects.toMatchObject({
    code: "READ_FAILED",
    message: "OpenMeter answered without the access of the customer.",
  });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();

  await expect(
    open(create()).read({ mode: "normal", signal: AbortSignal.abort() }),
  ).rejects.toThrow("aborted");
});
