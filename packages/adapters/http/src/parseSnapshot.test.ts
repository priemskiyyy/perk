import { describe, expect, test } from "vitest";

import { parseSnapshot } from "src/parseSnapshot";

const identity = { id: "ada", key: "ada" };

describe("parseSnapshot", () => {
  test.each<[string, unknown]>([
    [
      "the smallest one",
      { identity: { id: null, key: "anonymous" }, entitlements: {} },
    ],
    [
      "one of perk-server, with `null` for what does not apply",
      {
        identity,
        entitlements: {
          premium: {
            access: "granted",
            limit: null,
            recheckAt: 1,
            until: 2,
            plan: "pro",
          },
          albums: { access: "granted", limit: "unlimited", recheckAt: null },
          notes: { access: "unknown", limit: 3 },
        },
        evidence: {
          source: "network",
          issuedAt: 1,
          revalidatedAt: null,
          integrity: "unknown",
        },
      },
    ],
  ])("takes %s as it is", (_, answer) => {
    expect(parseSnapshot(answer)).toBe(answer);
  });

  const TIME = "a number or null";

  const premium = (record: object) => ({
    identity,
    entitlements: { premium: { access: "granted", ...record } },
  });

  const proven = (record: object) => ({
    identity,
    entitlements: {},
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt: null,
      integrity: "unknown",
      ...record,
    },
  });

  test.each<[string, string, unknown]>([
    ["identity.id", "a text or null", "<html>"],
    ["identity.id", "a text or null", null],
    ["identity.id", "a text or null", []],
    ["identity.id", "a text or null", { identity: { id: 42, key: "a" } }],
    ["identity.key", "a text", { identity: { id: null } }],
    ["entitlements", "an object", { identity }],
    ["entitlements", "an object", { identity, entitlements: [] }],
    [
      "entitlements.premium.access",
      "granted, denied or unknown",
      { identity, entitlements: { premium: true } },
    ],
    [
      "entitlements.premium.access",
      "granted, denied or unknown",
      premium({ access: "toString" }),
    ],
    ["entitlements.premium.recheckAt", TIME, premium({ recheckAt: "2026" })],
    ["entitlements.premium.until", TIME, premium({ until: "2026" })],
    [
      "entitlements.premium.limit",
      'a number, "unlimited" or null',
      premium({ limit: "3" }),
    ],
    [
      "evidence.source",
      "cache, network, device or unknown",
      { ...proven({}), evidence: null },
    ],
    ["evidence.issuedAt", TIME, proven({ issuedAt: undefined })],
    ["evidence.revalidatedAt", TIME, proven({ revalidatedAt: "2026" })],
    [
      "evidence.integrity",
      "verified, unverified, failed or unknown",
      proven({ integrity: "good" }),
    ],
  ])("says what is wrong: `%s` has to be %s", (path, needs, answer) => {
    expect(() => parseSnapshot(answer)).toThrow(
      new Error(
        `The answer of the backend cannot be read: \`${path}\` has to be ${needs}.`,
      ),
    );
  });
});
