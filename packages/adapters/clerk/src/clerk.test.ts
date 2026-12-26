import { __experimental_JWTPayloadToAuthObjectProperties as readByClerk } from "@clerk/shared/jwtPayloadParser";
import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test, vi } from "vitest";

import { clerk } from "src/clerk";
import { createToken, fakeClerk } from "src/fakeClerk.fixture";
import type { ClerkClaims } from "src/types/ClerkClaims";

const signal = new AbortController().signal;

const open = (
  fake: ReturnType<typeof fakeClerk>,
  { keys = ["premium"], invalidate = () => {}, now = Date.now } = {},
) => clerk({ sdk: fake.sdk }).open({ keys, invalidate, now });

const read = (claims: Partial<ClerkClaims>) =>
  open(fakeClerk(claims)).read({ mode: "normal", signal });

const getAccess = async (claims: Partial<ClerkClaims>, key: string) =>
  (await read(claims)).entitlement(key).access;

test("creating the adapter calls nothing on Clerk", () => {
  const fake = fakeClerk();

  clerk({ sdk: fake.sdk });

  expect(fake.calls).toEqual([]);
  expect(fake.listeners.size).toBe(0);
});

test("a feature of the token is granted, and any other one is denied", async () => {
  const claims = { pla: "u:pro", fea: "u:premium ,o:sso, uo:exports" };
  const { entitlement: find, native, identity } = await read(claims);

  expect(identity).toEqual({ id: "ada", key: "ada" });
  expect(native).toMatchObject({ sub: "ada", ...claims });
  expect(find("premium")).toEqual({
    access: "granted",
    native: { slug: "premium", user: true, organization: false },
    recheckAt: 1_060_000,
  });

  for (const key of ["other", "constructor", "u", "u:"]) {
    expect(find(key)).toEqual({
      access: "denied",
      native: null,
      recheckAt: 1_060_000,
    });
  }
});

test.each([
  ["premium", "granted"],
  ["user:premium", "granted"],
  ["u:premium", "granted"],
  ["org:premium", "denied"],
  ["sso", "granted"],
  ["org:sso", "granted"],
  ["o:sso", "granted"],
  ["organization:sso", "granted"],
  ["user:sso", "denied"],
  ["user:exports", "granted"],
  ["org:exports", "granted"],
])("%s is %s, for the scope that is asked", async (key, access) => {
  expect(
    await getAccess({ pla: "u:pro", fea: "u:premium,o:sso,uo:exports" }, key),
  ).toBe(access);
});

test("a plan without features brings none, and a token without a plan says nothing", async () => {
  expect(await getAccess({ pla: "u:free_user" }, "premium")).toBe("denied");
  expect(await getAccess({ pla: "u:free_user", fea: "" }, "premium")).toBe(
    "denied",
  );
  expect(await getAccess({}, "premium")).toBe("unknown");
  expect(await getAccess({ fea: "u:premium" }, "premium")).toBe("granted");
});

test("an older token, and a session that is not through, say nothing", async () => {
  const claims = { pla: "u:pro", fea: "u:premium" };

  expect(await getAccess({ ...claims, v: 1 }, "premium")).toBe("unknown");
  expect(await getAccess({ ...claims, sts: "pending" }, "premium")).toBe(
    "unknown",
  );
  expect(await getAccess({ ...claims, sts: "active" }, "premium")).toBe(
    "granted",
  );
});

test("an organization is part of the subject, as Clerk's own code reads it", async () => {
  const claims = { pla: "o:team", o: { id: "org_7" }, name: "Zoë ~~~~~?????" };
  const { identity, native } = await read(claims);
  const [, payload] = createToken(claims).split(".");

  expect(payload).toMatch(/-.*_|_.*-/);
  expect(identity).toEqual({ id: "ada", key: "ada/org_7" });
  expect(native).toMatchObject(claims);
  expect(Reflect.apply(readByClerk, undefined, [{ ...native }])).toMatchObject({
    userId: "ada",
    orgId: "org_7",
  });
});

test("somebody who is signed out has nothing, and Clerk is not asked", async () => {
  const fake = fakeClerk();

  fake.state.stage = "out";

  const snapshot = await open(fake).read({ mode: "refresh", signal });

  expect(snapshot.identity.id).toBeNull();
  expect(snapshot.native).toBeNull();
  expect(snapshot.entitlement("premium").access).toBe("denied");
  expect(fake.calls).toEqual([]);
});

const createPerk = (fake: ReturnType<typeof fakeClerk>) =>
  new Perk({
    adapter: clerk({ sdk: fake.sdk }),
    schema: { premium: entitlement() },
  });

test.each<["in" | "out", string]>([
  ["in", "granted"],
  ["out", "denied"],
])(
  "Clerk that has not loaded is no answer, and %s is one",
  async (stage, access) => {
    const fake = fakeClerk({ pla: "u:pro", fea: "u:premium" });
    const perk = createPerk(fake);

    fake.state.stage = "loading";
    await expect(perk.start()).rejects.toMatchObject({
      code: "READ_FAILED",
      message: expect.stringContaining("Clerk has not loaded yet."),
    });
    expect(perk.entitlement("premium").get()).toBe("unknown");

    fake.state.stage = stage;
    fake.emit();
    await vi.waitFor(() =>
      expect(perk.entitlement("premium").get()).toBe(access),
    );
    perk.dispose();
  },
);

test("a session without a token is no answer", async () => {
  const fake = fakeClerk();

  fake.state.token = null;
  await expect(open(fake).read({ mode: "normal", signal })).rejects.toThrow(
    "Clerk has no token",
  );
});

test("between two sessions nobody has anything, and the same one comes back", async () => {
  const fake = fakeClerk({ pla: "u:pro", fea: "u:premium" });
  const perk = createPerk(fake);

  await perk.start();
  expect(perk.entitlement("premium").get()).toBe("granted");

  fake.state.stage = "between";
  fake.emit();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("unknown"),
  );
  expect(perk.snapshot.get()).toBeNull();
  expect(perk.status.get()).toMatchObject({
    evidence: { source: "unknown", issuedAt: null, revalidatedAt: null },
  });

  fake.state.stage = "in";
  fake.emit();
  await vi.waitFor(() =>
    expect(perk.entitlement("premium").get()).toBe("granted"),
  );
  perk.dispose();
});

test("another user in the same Perk is refused, and never shown with the first one's access", async () => {
  const fake = fakeClerk({ pla: "u:pro", fea: "u:premium" });

  const perk = createPerk(fake);

  await perk.start({ identity: "ada" });
  expect(perk.entitlement("premium").get()).toBe("granted");

  fake.state.token = createToken({ sub: "bob", pla: "u:free_user" });
  fake.emit();
  await vi.waitFor(() =>
    expect(perk.status.get()).toMatchObject({
      state: "error",
      error: { code: "IDENTITY_MISMATCH" },
    }),
  );
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("only a refresh asks for a new token, and says so", async () => {
  const fake = fakeClerk({ pla: "u:pro" });
  const session = open(fake, { now: () => 5_000 });

  const normal = await session.read({ mode: "normal", signal });
  const refreshed = await session.read({ mode: "refresh", signal });

  expect(fake.calls).toEqual([
    'getToken {"skipCache":false}',
    'getToken {"skipCache":true}',
  ]);
  expect(normal.evidence).toEqual({
    source: "unknown",
    issuedAt: 1_000_000,
    revalidatedAt: null,
    integrity: "unverified",
  });
  expect(refreshed.evidence).toEqual({
    source: "network",
    issuedAt: 1_000_000,
    revalidatedAt: 5_000,
    integrity: "unverified",
  });
});

test("the token of a refresh is still the one that was proven, and another one is not", async () => {
  const fake = fakeClerk({ pla: "u:pro" });
  let clock = 5_000;
  const session = open(fake, { now: () => clock });

  await session.read({ mode: "refresh", signal });
  clock = 9_000;

  const again = await session.read({ mode: "normal", signal });

  expect(again.evidence).toMatchObject({
    source: "cache",
    revalidatedAt: 5_000,
  });

  fake.state.token = createToken({ pla: "u:free_user" });

  const other = await session.read({ mode: "normal", signal });

  expect(other.evidence).toMatchObject({
    source: "unknown",
    revalidatedAt: null,
  });
});

test.each(["premium", "u:premium", "user:premium", "o:sso", "org:sso"])(
  "%s is a feature of Clerk",
  (key) => {
    expect(() => open(fakeClerk(), { keys: [key] })).not.toThrow();
  },
);

test.each(["admin:premium", "org:team:premium", "admin:user:premium"])(
  "%s is told at the start",
  (key) => {
    expect(() => open(fakeClerk(), { keys: [key] })).toThrow(
      `"${key}" is no feature of Clerk.`,
    );
  },
);

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const claims = { v: 2, sub: "ada", iat: 1_000, exp: 1_060, pla: "u:pro" };

test.each([
  ["no claims", null],
  ["nobody", { ...claims, sub: undefined }],
  ["no time", { ...claims, iat: "yesterday" }],
  ["no end", { ...claims, exp: undefined }],
  ["another way to say its version", { ...claims, v: "2" }],
  ["a state that is no text", { ...claims, sts: 1 }],
  ["plans that are no text", { ...claims, pla: ["u:pro"] }],
  ["features that are no text", { ...claims, fea: ["u:premium"] }],
  ["an organization without an id", { ...claims, o: {} }],
])("a token with %s is no answer, and no no", async (_, payload) => {
  const fake = fakeClerk();

  fake.state.token = ["header", encode(payload), "signature"].join(".");
  await expect(open(fake).read({ mode: "normal", signal })).rejects.toThrow(
    "The session token of Clerk holds no claims that Perk can read.",
  );
});

test("a token from before Clerk counted its versions says nothing, and is no failure", async () => {
  const fake = fakeClerk();
  const { v, ...old } = claims;

  expect(v).toBe(2);
  fake.state.token = ["header", encode(old), "signature"].join(".");

  const { entitlement } = await open(fake).read({ mode: "normal", signal });

  expect(entitlement("premium").access).toBe("unknown");
});

test("a token that is none is no answer either", async () => {
  const fake = fakeClerk();

  fake.state.token = "no token";
  await expect(open(fake).read({ mode: "normal", signal })).rejects.toThrow(
    "The session token of Clerk holds no claims that Perk can read.",
  );
});
