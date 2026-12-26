import { entitlement, Perk } from "@priemskiyyy/perk";
import { Client } from "recurly";
import { HttpAdapter, HttpResponse } from "recurly/lib/recurly/HttpAdapter";
import { expect, test } from "vitest";

import { recurly } from "src/recurly";

const JSON_TYPE = "application/json; charset=utf-8";

type Answer = { status: number; type?: string; body: string };

const createPerk = (answer: (url: URL) => Answer) => {
  const asked: string[] = [];

  class LocalHttp extends HttpAdapter {
    override async execute(_: string, address: string) {
      const url = new URL(address);
      const { status, type = JSON_TYPE, body } = answer(url);

      asked.push(`${url.pathname}${url.search}`);

      return new HttpResponse(status, { "content-type": type }, body);
    }
  }

  const perk = new Perk({
    adapter: recurly({
      sdk: new Client("placeholder", { httpAdapter: new LocalHttp() }),
      account: "code-ada",
    }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

  return { perk, asked };
};

const createEntitlement = (code: string) => ({
  object: "entitlement",
  customer_permission: { object: "customer_permission", id: "1", code },
});

test("Recurly's own library reads every page for the adapter", async () => {
  const { perk, asked } = createPerk(({ searchParams }) => ({
    status: 200,
    body: JSON.stringify({
      object: "list",
      has_more: !searchParams.has("cursor"),
      next: "/accounts/code-ada/entitlements?cursor=second",
      data: [
        createEntitlement(searchParams.has("cursor") ? "premium" : "seats"),
      ],
    }),
  }));

  await perk.start();

  expect(asked).toEqual([
    "/accounts/code-ada/entitlements",
    "/accounts/code-ada/entitlements?cursor=second",
  ]);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  perk.dispose();
});

test.each([401, 404, 500, 503])(
  "status %i is no answer, and nobody loses anything",
  async (status) => {
    const { perk } = createPerk(() => ({
      status,
      body: JSON.stringify({
        error: { type: "not_found", message: "no", params: [] },
      }),
    }));

    await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
    expect(perk.entitlement("premium").get()).toBe("unknown");
    perk.dispose();
  },
);

test.each([
  ["a page of HTML", "text/html", "<html>Sign in to the Wi-Fi</html>"],
  ["an empty object", JSON_TYPE, "{}"],
])("%s with status 200 is no answer either", async (_, type, body) => {
  const { perk } = createPerk(() => ({ status: 200, type, body }));

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});
