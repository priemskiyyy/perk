import { entitlement, Perk } from "@priemskiyyy/perk";
import { Salable } from "@salable/sdk";
import { afterEach, expect, test, vi } from "vitest";

import { salable } from "src/salable";

const serve = (status: number, body: unknown) => {
  const fetch = vi.fn<(url: string) => Promise<Response>>(async () =>
    Response.json(body, { status }),
  );

  vi.stubGlobal("fetch", fetch);

  return fetch;
};

const createPerk = () =>
  new Perk({
    adapter: salable({
      sdk: new Salable("placeholder"),
      grantee: "user 42/ä",
      owner: "team_1",
    }),
    schema: { premium: entitlement(), exports: entitlement() },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("Salable's own client asks one question for the adapter", async () => {
  const fetch = serve(200, {
    type: "object",
    data: {
      entitlements: [
        {
          type: "entitlement",
          value: "premium",
          expiryDate: "2099-01-01T00:00:00.000Z",
        },
      ],
      signature: "3045",
    },
  });

  const perk = createPerk();

  await perk.start();

  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    "https://salable.app/api/entitlements/check?granteeId=user%2042%2F%C3%A4&owner=team_1",
  ]);
  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  perk.dispose();
});

test.each([
  ["a grantee that it does not know", 404, { error: "Not found" }],
  ["an answer without its data", 200, {}],
])(
  "%s is unknown through Salable's own client, too",
  async (_, status, body) => {
    serve(status, body);

    const perk = createPerk();

    await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
    expect(perk.entitlement("premium").get()).toBe("unknown");
    perk.dispose();
  },
);
