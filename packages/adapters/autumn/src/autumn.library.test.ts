import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { Autumn } from "autumn-js";
import { afterEach, expect, test, vi } from "vitest";

import { autumn } from "src/autumn";

const customer = {
  id: "cus_1",
  name: null,
  email: null,
  created_at: 0,
  fingerprint: null,
  stripe_id: null,
  env: "live",
  metadata: {},
  send_email_receipts: false,
  billing_controls: {},
  subscriptions: [],
  purchases: [],
  balances: {},
  flags: {},
  licenses: [],
};

const checks = {
  premium: {
    allowed: true,
    customer_id: "cus_1",
    balance: null,
    flag: {
      id: "flag_1",
      plan_id: "pro",
      expires_at: null,
      feature_id: "premium",
    },
  },
  exports: { allowed: false, customer_id: "cus_1", balance: null, flag: null },
  calls: {
    allowed: true,
    customer_id: "cus_1",
    balance: {
      feature_id: "calls",
      granted: 100,
      remaining: 40,
      usage: 60,
      unlimited: false,
      overage_allowed: false,
      max_purchase: null,
      next_reset_at: null,
    },
    flag: null,
  },
};

const serve = (
  check: (feature: string) => Response,
  getCustomer = () => Response.json(customer),
) => {
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = new Request(input, init);
      const { feature_id }: { feature_id?: string } = await request.json();

      return feature_id === undefined ? getCustomer() : check(feature_id);
    },
  );
};

const createPerk = () =>
  new Perk({
    adapter: autumn({
      sdk: new Autumn({ secretKey: "am_1" }),
      customer: "cus_1",
    }),
    schema: { premium: entitlement(), exports: entitlement(), calls: limit() },
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

test("Autumn's own library answers for each feature", async () => {
  serve((feature) =>
    Response.json(new Map(Object.entries(checks)).get(feature)),
  );

  const perk = createPerk();

  await perk.start();

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  expect(perk.limit("calls").get()).toBe(100);
  perk.dispose();
});

test("their library lets everybody in while it is down, and Perk does not", async () => {
  const said = vi.spyOn(console, "error").mockImplementation(() => {});

  serve(() => Response.json({}, { status: 503 }));

  const perk = createPerk();

  await perk.start();

  expect(said).toHaveBeenCalledWith(expect.stringContaining("failing open"));
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(perk.limit("calls").get()).toBe("unknown");
  perk.dispose();
  said.mockRestore();
});

test.each([
  ["a page of HTML", new Blob(["<html>Sign in to the Wi-Fi</html>"])],
  ["an empty object", new Blob(["{}"], { type: "application/json" })],
])("%s with status 200 is no answer", async (_, body) => {
  serve(() => new Response(body, { status: 200 }));

  const perk = createPerk();

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  perk.dispose();
});

test("a customer who is not there is no answer, and no feature is asked", async () => {
  const asked: string[] = [];

  serve(
    (feature) => {
      asked.push(feature);

      return Response.json(new Map(Object.entries(checks)).get(feature));
    },
    () => Response.json({ code: "customer_not_found" }, { status: 404 }),
  );

  const perk = createPerk();

  await expect(perk.start()).rejects.toMatchObject({ code: "READ_FAILED" });
  expect(perk.entitlement("premium").get()).toBe("unknown");
  expect(asked).toEqual([]);
  perk.dispose();
});
