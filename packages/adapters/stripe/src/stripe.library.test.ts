import { entitlement, Perk } from "@priemskiyyy/perk";
import Stripe from "stripe";
import { afterEach, expect, test, vi } from "vitest";

import { stripe } from "src/stripe";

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
    adapter: stripe({
      sdk: new Stripe("sk_test_1", {
        httpClient: Stripe.createFetchHttpClient(),
        maxNetworkRetries: 0,
      }),
      customer: "cus_1",
    }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("Stripe's own library reads every page for the adapter", async () => {
  const asked = serve(({ searchParams }) =>
    Response.json({
      object: "list",
      url: "/v1/entitlements/active_entitlements",
      has_more: !searchParams.has("starting_after"),
      data: [
        searchParams.has("starting_after")
          ? { id: "ent_2", lookup_key: "premium" }
          : { id: "ent_1", lookup_key: "seats" },
      ],
    }),
  );

  const perk = createPerk();

  await perk.start();

  expect(asked).toEqual([
    "/v1/entitlements/active_entitlements?customer=cus_1&limit=100",
    "/v1/entitlements/active_entitlements?customer=cus_1&limit=100&starting_after=ent_1",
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
