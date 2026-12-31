import { OpenMeter } from "@openmeter/sdk";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { afterEach, expect, test, vi } from "vitest";

import { openmeter } from "src/openmeter";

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
    adapter: openmeter({
      sdk: new OpenMeter({ apiKey: "om_1", baseUrl: "https://meter.test" }),
      customer: "user 42",
    }),
    schema: { premium: entitlement(), exports: entitlement(), calls: limit() },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("OpenMeter's own library asks one question for the adapter", async () => {
  const asked = serve(() =>
    Response.json({
      entitlements: {
        premium: { hasAccess: true },
        exports: { hasAccess: false },
        calls: { hasAccess: true, balance: 40, totalAvailableGrantAmount: 100 },
      },
    }),
  );

  const perk = createPerk();

  await perk.start();

  expect(asked).toEqual(["/api/v1/customers/user%2042/access"]);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  expect(perk.limit("calls").get()).toBe(100);
  perk.dispose();
});

// As the server 1.0.0-beta.240 answered: it leaves `hasAccess` out where it is false, although its own types have it always.
test("a feature that is used up has no `hasAccess` in the answer, and is denied", async () => {
  serve(() =>
    Response.json({
      entitlements: {
        premium: { hasAccess: true },
        calls: {
          balance: 0,
          overage: 1,
          totalAvailableGrantAmount: 100,
          usage: 101,
        },
      },
    }),
  );

  const perk = createPerk();

  await perk.start();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.limit("calls").get()).toBe(0);
  perk.dispose();
});

test.each([401, 404, 500, 503])(
  "status %i is no answer, and nobody loses anything",
  async (status) => {
    serve(() => Response.json({ title: "No", detail: "no" }, { status }));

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
