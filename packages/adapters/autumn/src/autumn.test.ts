import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { autumn } from "src/autumn";
import { createBalance, fakeAutumn } from "src/fakeAutumn.fixture";
import type { AutumnCheckLike } from "src/types/AutumnCheckLike";

const KEYS = ["premium", "messages", "sso"];
const signal = new AbortController().signal;

const create = () =>
  fakeAutumn({
    ada: {
      premium: { allowed: true, flag: { expiresAt: 5_000 } },
      messages: {
        allowed: true,
        balance: createBalance("messages", { nextResetAt: 9_000 }),
      },
      seats: {
        allowed: true,
        balance: createBalance("seats", { unlimited: true }),
      },
      images: { allowed: true, balance: createBalance("credits") },
      tokens: { balance: createBalance("tokens", { nextResetAt: 7_000 }) },
    },
  });

const read = (
  fake: ReturnType<typeof fakeAutumn>,
  { customer = "ada", keys = KEYS, abort = signal, now = Date.now } = {},
) =>
  autumn({ sdk: fake.sdk, customer })
    .open({ keys, invalidate: () => {}, now })
    .read({ mode: "normal", signal: abort });

test("creating the adapter calls nothing on the client", () => {
  const fake = create();

  autumn({ sdk: fake.sdk, customer: "ada" });

  expect(fake.calls).toEqual([]);
});

test("Autumn decides each feature, after the customer was found, and records no usage", async () => {
  const fake = create();
  const { entitlement: find, identity, native } = await read(fake);

  expect(identity).toEqual({ id: "ada", key: "ada" });
  expect(find("premium")).toMatchObject({
    access: "granted",
    recheckAt: 5_000,
    limit: null,
  });
  expect(find("messages")).toMatchObject({
    access: "granted",
    recheckAt: 9_000,
    limit: 100,
  });
  expect(find("sso")).toMatchObject({ access: "denied", recheckAt: null });
  expect(Object.keys(native)).toEqual(KEYS);
  expect(fake.calls).toEqual([
    "get ada",
    ...KEYS.map(
      (featureId) =>
        `check ${JSON.stringify({ customerId: "ada", featureId })}`,
    ),
  ]);
});

test("a feature that was never asked for is unknown", async () => {
  const { entitlement: find } = await read(create());

  expect(find("never asked")).toEqual({
    access: "unknown",
    native: null,
    recheckAt: null,
  });
});

test("when they let everybody in because they are down, everybody keeps what they had", async () => {
  const features: Record<string, Partial<AutumnCheckLike>> = {
    premium: { allowed: true, flag: { expiresAt: null } },
    messages: {
      allowed: true,
      balance: createBalance("messages", { granted: 10 }),
    },
    sso: { allowed: false },
  };

  const perk = new Perk({
    adapter: autumn({
      sdk: fakeAutumn({ ada: features }).sdk,
      customer: "ada",
    }),
    schema: { premium: entitlement(), messages: limit(), sso: entitlement() },
  });

  await perk.start();

  for (const feature of ["premium", "messages", "sso"]) {
    features[feature] = { allowed: true };
  }

  await expect(perk.refresh()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.limit("messages").get()).toBe(10);
  expect(perk.entitlement("sso").get()).toBe("denied");
  perk.dispose();
});

test("when they let everybody in for one feature from the start, only that one is unknown", async () => {
  const features: Record<string, Partial<AutumnCheckLike>> = {
    premium: { allowed: true, flag: { expiresAt: null } },
    messages: { allowed: true },
  };

  const perk = new Perk({
    adapter: autumn({
      sdk: fakeAutumn({ ada: features }).sdk,
      customer: "ada",
    }),
    schema: { premium: entitlement(), messages: limit() },
  });

  await perk.start();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.limit("messages").get()).toBe("unknown");

  await perk.refresh();

  expect(perk.limit("messages").get()).toBe("unknown");

  features.messages = {
    allowed: true,
    balance: createBalance("messages", { granted: 10 }),
  };

  await perk.refresh();

  expect(perk.limit("messages").get()).toBe(10);

  features.messages = { allowed: true };

  await expect(perk.refresh()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.limit("messages").get()).toBe(10);
  perk.dispose();
});

test("a feature that they let everybody in for is no plan of anybody", async () => {
  const fake = fakeAutumn({ ada: { premium: { allowed: true } } });
  const { entitlement: find } = await read(fake, { keys: ["premium"] });

  expect(find("premium")).toMatchObject({
    access: "unknown",
    native: { allowed: true, balance: null, flag: null },
    recheckAt: null,
  });
});

test("a limit is the granted amount of the feature itself", async () => {
  const perk = new Perk({
    adapter: autumn({ sdk: create().sdk, customer: "ada" }),
    schema: {
      messages: limit(),
      seats: limit(),
      images: limit(),
      tokens: limit(),
    },
  });

  await perk.start();

  expect(perk.limit("messages").get()).toBe(100);
  expect(perk.limit("seats").get()).toBe("unlimited");
  expect(perk.limit("images").get()).toBe("unknown");
  expect(perk.limit("tokens").get()).toBe(0);
  perk.dispose();
});

test("somebody whom Autumn does not know is an error, and is not created", async () => {
  const fake = create();

  await expect(read(fake, { customer: "stranger" })).rejects.toThrow(
    "There is no such customer.",
  );
  expect(fake.calls).toEqual(["get stranger"]);
});

test("a read that nobody waits for asks no further", async () => {
  const fake = create();

  await expect(
    read(fake, { abort: AbortSignal.abort() }),
  ).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(fake.calls).toEqual(["get ada"]);
});

test("the answer comes from the network, at the time of the read", async () => {
  const { evidence } = await read(create(), { now: () => 1_000 });

  expect(evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: 1_000,
    integrity: "unknown",
  });
});
