import * as kindeUtils from "@kinde/js-utils";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { kinde } from "src/kinde";

const createToken = (claims: Record<string, string>) =>
  ["e30", Buffer.from(JSON.stringify(claims)).toString("base64url"), "x"].join(
    ".",
  );

const createPage = (features: Record<string, number>, next: string | null) => ({
  data: {
    org_code: "org_1",
    plans: [{ key: "pro", subscribed_on: "2026-12-01T00:00:00Z" }],
    entitlements: Object.entries(features).map(([feature, amount]) => ({
      id: `entitlement_${feature}`,
      feature_key: feature,
      feature_name: feature,
      price_name: feature,
      entitlement_limit_max: amount,
    })),
  },
  metadata: { has_more: next !== null, next_page_starting_after: next },
});

const serve = (pages: Readonly<Record<string, unknown>>) => {
  const fetch = vi.fn<(url: string) => Promise<Response>>(async (url) => {
    const page = pages[url.replace("https://lumen.kinde.test/", "")];

    return page === undefined
      ? new Response(null, { status: 503 })
      : Response.json(page);
  });

  vi.stubGlobal("fetch", fetch);

  return fetch;
};

const createPerk = () =>
  new Perk({
    adapter: kinde({ sdk: kindeUtils }),
    schema: { sso: entitlement(), audit: entitlement(), exports: limit() },
  });

beforeEach(async () => {
  const storage = new kindeUtils.MemoryStorage();

  await storage.setSessionItem(
    kindeUtils.StorageKeys.accessToken,
    createToken({
      iss: "https://lumen.kinde.test",
      sub: "kp_ada",
      org_code: "org_1",
    }),
  );
  kindeUtils.setActiveStorage(storage);
});

afterEach(() => {
  kindeUtils.clearActiveStorage();
  vi.unstubAllGlobals();
});

test("Kinde's own library reads every page for the adapter", async () => {
  const fetch = serve({
    "account_api/v1/entitlements": createPage({ sso: 1 }, "entitlement_sso"),
    "account_api/v1/entitlements?starting_after=entitlement_sso": createPage(
      { exports: 50 },
      null,
    ),
  });

  const perk = createPerk();

  await perk.start();

  expect(fetch).toHaveBeenCalledTimes(2);
  expect(perk.entitlement("sso").get()).toBe("granted");
  expect(perk.limit("exports").get()).toBe(50);
  expect(perk.entitlement("audit").get()).toBe("denied");
  perk.dispose();
});

test("a page that does not come fails the whole read, so nothing is denied", async () => {
  serve({
    "account_api/v1/entitlements": createPage({ sso: 1 }, "entitlement_sso"),
  });

  const perk = createPerk();

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("audit").get()).toBe("unknown");
  perk.dispose();
});

test("somebody who is signed out of Kinde's library is unknown", async () => {
  const fetch = serve({});

  kindeUtils.clearActiveStorage();

  const perk = createPerk();

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("sso").get()).toBe("unknown");
  expect(fetch).not.toHaveBeenCalled();
  perk.dispose();
});
