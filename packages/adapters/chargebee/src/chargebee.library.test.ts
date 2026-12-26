import { entitlement, Perk } from "@priemskiyyy/perk";
import Chargebee from "chargebee";
import { afterEach, expect, test, vi } from "vitest";

import { chargebee } from "src/chargebee";

const serve = (answer: (url: URL) => Response) => {
  const asked: string[] = [];

  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(new Request(input, init).url);

      asked.push(`${url.pathname}${url.search}`);

      return answer(url);
    },
  );

  return asked;
};

const createPerk = () =>
  new Perk({
    adapter: chargebee({
      sdk: new Chargebee({ site: "acme", apiKey: "cb_1" }),
      customer: "cus_1",
    }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

const createEntitlement = (feature: string, isEnabled: boolean) => ({
  customer_entitlement: {
    customer_id: "cus_1",
    feature_id: feature,
    is_enabled: isEnabled,
  },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("Chargebee's own library reads every page for the adapter", async () => {
  const asked = serve(({ searchParams }) =>
    Response.json(
      searchParams.has("offset")
        ? { list: [createEntitlement("premium", true)] }
        : { list: [createEntitlement("exports", false)], next_offset: "[1]" },
    ),
  );

  const perk = createPerk();

  await perk.start();

  expect(asked).toEqual([
    "/api/v2/customers/cus_1/customer_entitlements?limit=100&consolidate_entitlements=true",
    "/api/v2/customers/cus_1/customer_entitlements?limit=100&consolidate_entitlements=true&offset=%5B1%5D",
  ]);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  perk.dispose();
});

test.each([401, 404, 500, 503])(
  "status %i is no answer, and nobody loses anything",
  async (status) => {
    serve(() => Response.json({ error: { message: "no" } }, { status }));

    const perk = createPerk();

    await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
    expect(perk.entitlement("premium").get()).toBe("unknown");
    perk.dispose();
  },
);

test.each([
  ["a page of HTML", new Blob(["<html>Sign in to the Wi-Fi</html>"])],
  ["an empty object", new Blob(["{}"], { type: "application/json" })],
])("%s with status 200 is no answer either", async (_, body) => {
  serve(() => new Response(body, { status: 200 }));

  const perk = createPerk();

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});
