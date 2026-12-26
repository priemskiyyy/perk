import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { adaptyCapacitor } from "src/adaptyCapacitor";
import { fakeAdaptyCapacitor } from "src/fakeAdaptyCapacitor.fixture";

const USER = "user_42";
const signal = new AbortController().signal;

const FORBIDDEN =
  /^(makePurchase|makePromotedPurchase|restorePurchases|getFlow|getPaywallProducts)/;

const open = (
  fake: Pick<ReturnType<typeof fakeAdaptyCapacitor>, "sdk">,
  invalidate = () => {},
) =>
  adaptyCapacitor({ sdk: fake.sdk }).open({
    keys: ["premium"],
    invalidate,
    now: Date.now,
  });

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test("creating the adapter calls nothing on the plugin", () => {
  const fake = fakeAdaptyCapacitor();

  adaptyCapacitor({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
});

test("an active access level grants its entitlement; an inactive or absent one denies it", async () => {
  const fake = fakeAdaptyCapacitor();

  fake.grant(fake.state.profileId, "premium");
  fake.grant(fake.state.profileId, "exports", { isActive: false });

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: { id: "premium", isActive: true, isInGracePeriod: false },
    recheckAt: null,
  });
  expect(snapshot.entitlement("exports")).toMatchObject({
    access: "denied",
    native: { id: "exports", isActive: false },
  });
  expect(snapshot.entitlement("ai")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
});

test("a profile without access levels denies everything, and prototype names are never found", async () => {
  const snapshot = await open(fakeAdaptyCapacitor()).read({
    mode: "normal",
    signal,
  });

  for (const key of ["premium", "constructor", "__proto__"]) {
    expect(snapshot.entitlement(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: null,
    });
  }
});

test("an active access level's expiry is its recheck hint, and a lifetime one has none", async () => {
  const fake = fakeAdaptyCapacitor();
  const expiresAt = new Date("2026-10-24T12:00:00.000Z");

  fake.grant(fake.state.profileId, "premium", { expiresAt });
  fake.grant(fake.state.profileId, "lifetime");

  const snapshot = await open(fake).read({ mode: "normal", signal });

  expect(snapshot.entitlement("premium").recheckAt).toBe(expiresAt.getTime());
  expect(snapshot.entitlement("lifetime").recheckAt).toBeNull();
});

test("the profile id is the subject's key, and the customer user id is the user", async () => {
  const fake = fakeAdaptyCapacitor();
  const session = open(fake);

  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: "profile-1",
  });

  await session.identity?.(USER, { signal });

  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: USER,
    key: "profile-1",
  });
});

test("Adapty proves nothing about where a profile came from, even on refresh", async () => {
  const snapshot = await open(fakeAdaptyCapacitor()).read({
    mode: "refresh",
    signal,
  });

  expect(snapshot.evidence).toEqual({
    source: "unknown",
    issuedAt: null,
    revalidatedAt: null,
    integrity: "unknown",
  });
});

test("switching to the current user or to anonymous while anonymous calls neither identify nor logout", async () => {
  const fake = fakeAdaptyCapacitor();
  const session = open(fake);

  await session.identity?.(null, { signal });
  await session.identity?.(USER, { signal });
  await session.identity?.(USER, { signal });

  expect(fake.calls.filter((call) => /^(identify|logout)/.test(call))).toEqual([
    `identify ${USER}`,
  ]);
});

test("signing out calls logout once, and Adapty's new anonymous profile is a new subject", async () => {
  const fake = fakeAdaptyCapacitor();
  const session = open(fake);

  await session.identity?.(USER, { signal });
  await session.identity?.(null, { signal });
  await session.identity?.(null, { signal });

  expect(fake.calls.filter((call) => call === "logout")).toHaveLength(1);
  expect((await session.read({ mode: "normal", signal })).identity).toEqual({
    id: null,
    key: "profile-2",
  });
});

test("a loaded profile asks Perk to read again, and disposal removes that session's listener only", async () => {
  const fake = fakeAdaptyCapacitor();
  const first = vi.fn();
  const second = vi.fn();

  const firstSession = open(fake, first);

  open(fake, second);
  fake.emitProfile();
  firstSession.dispose();
  fake.emitProfile();

  expect(first).toHaveBeenCalledOnce();
  expect(second).toHaveBeenCalledTimes(2);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(1));
});

test("a dispose before the listener's handle arrives removes the listener once it does", async () => {
  const fake = fakeAdaptyCapacitor();

  open(fake).dispose();

  expect(fake.listeners.size).toBe(1);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(0));
});

test("a registration or a removal the plugin rejects, as it does on the web, surfaces nowhere and leaves reads working", async () => {
  const fake = fakeAdaptyCapacitor();

  const unregistered = open({
    sdk: {
      ...fake.sdk,
      addListener: async () => {
        throw new Error("[Adapty] Web platform is not supported");
      },
    },
  });

  const unremovable = open({
    sdk: {
      ...fake.sdk,
      addListener: async () => ({
        remove: async () => {
          throw new Error("[Adapty] Web platform is not supported");
        },
      }),
    },
  });

  await settle();
  await expect(
    unregistered.read({ mode: "normal", signal }),
  ).resolves.toMatchObject({ identity: { key: "profile-1" } });
  unregistered.dispose();
  unremovable.dispose();
  await settle();
});

test("a purchase completed elsewhere reaches Perk, and no purchase, restore or paywall API is called", async () => {
  const fake = fakeAdaptyCapacitor();

  const perk = new Perk({
    adapter: adaptyCapacitor({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

  await perk.start({ identity: USER });
  expect(perk.entitlement("premium").get()).toBe("denied");

  fake.grant(fake.state.profileId, "premium");
  fake.emitProfile();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );

  await perk.refresh();
  await perk.identity(null);
  expect(perk.entitlement("premium").get()).toBe("denied");

  await perk.identity(USER);
  expect(perk.entitlement("premium").get()).toBe("granted");
  perk.dispose();

  expect(fake.calls.filter((call) => FORBIDDEN.test(call))).toEqual([]);
  await vi.waitFor(() => expect(fake.listeners.size).toBe(0));
});
