import { entitlement, Perk } from "@priemskiyyy/perk";
import { expect, test } from "vitest";

import { fakeRevenueCatApi } from "src/fakeRevenueCatApi.fixture";
import { revenuecatRest } from "src/revenuecatRest";

type FakeApi = ReturnType<typeof fakeRevenueCatApi>;

const USER = "user_42";
const NOW = 1_000;
const signal = new AbortController().signal;

const getPath = (input: RequestInfo | URL) =>
  input instanceof Request
    ? new URL(input.url).pathname
    : new URL(input).pathname;

type ReadOptions = {
  customer?: string;
  fetch?: typeof fetch;
  project?: { id: string; key: string };
};

const createAdapter = (
  api: FakeApi,
  {
    customer = USER,
    fetch = api.fetch,
    project = { id: api.state.project, key: api.state.key },
  }: ReadOptions = {},
) => revenuecatRest({ project, customer, fetch });

const read = (api: FakeApi, options: ReadOptions = {}) =>
  createAdapter(api, options)
    .open({
      keys: ["premium", "exports"],
      invalidate: () => {},
      now: () => NOW,
    })
    .read({ mode: "normal", signal });

const getFailure = async (api: FakeApi, options: ReadOptions = {}) => {
  const failure = await Promise.resolve(read(api, options)).catch(
    (error: unknown) => error,
  );

  expect(failure).toMatchObject({ code: "READ_FAILED" });

  return failure;
};

test("creating the adapter sends no request", () => {
  const api = fakeRevenueCatApi();

  createAdapter(api);

  expect(api.requests).toEqual([]);
});

test.each([
  [{ id: "", key: "sk_key" }, USER],
  [{ id: "proj", key: "" }, USER],
  [{ id: "proj", key: "sk_key" }, ""],
])(
  "an empty project id, key or customer is refused when the adapter is created",
  (project, customer) => {
    expect(() => revenuecatRest({ project, customer })).toThrow(
      expect.objectContaining({ code: "INVALID_CONFIGURATION" }),
    );
  },
);

test("an active entitlement grants its lookup key with its expiry as the recheck hint, and every other key is denied", async () => {
  const api = fakeRevenueCatApi();

  api.define("exports");
  api.grant(USER, "premium", 5_000);

  const snapshot = await read(api);

  expect(snapshot.entitlement("premium")).toEqual({
    access: "granted",
    native: {
      object: "customer.active_entitlement",
      entitlement_id: "entl_premium",
      expires_at: 5_000,
    },
    recheckAt: 5_000,
  });
  expect(snapshot.entitlement("exports")).toEqual({
    access: "denied",
    native: null,
    recheckAt: null,
  });
  expect(snapshot.entitlement("teams").access).toBe("denied");
  expect(snapshot.native).toEqual([
    {
      object: "customer.active_entitlement",
      entitlement_id: "entl_premium",
      expires_at: 5_000,
    },
  ]);
});

test("lifetime access has no recheck hint", async () => {
  const api = fakeRevenueCatApi();

  api.grant(USER, "premium");

  expect((await read(api)).entitlement("premium")).toMatchObject({
    access: "granted",
    recheckAt: null,
  });
});

test("names like constructor and __proto__ are denied, not found on Object.prototype", async () => {
  const api = fakeRevenueCatApi();

  api.grant(USER, "premium");

  const snapshot = await read(api);

  for (const key of ["constructor", "__proto__", "toString"]) {
    expect(snapshot.entitlement(key).access).toBe("denied");
  }
});

test("a customer RevenueCat has never seen is denied everything", async () => {
  const api = fakeRevenueCatApi();

  api.define("premium");

  const snapshot = await read(api, { customer: "user_never_seen" });

  expect(snapshot.entitlement("premium").access).toBe("denied");
  expect(snapshot.native).toEqual([]);
});

test("a project RevenueCat does not have fails the read instead of denying", async () => {
  const api = fakeRevenueCatApi();

  expect(
    await getFailure(api, {
      project: { id: "proj_elsewhere", key: api.state.key },
    }),
  ).toMatchObject({
    message: "RevenueCat has no such project, or the key cannot read it.",
  });
});

test("an active entitlement the project's list cannot name leaves unlisted keys unknown, never denied", async () => {
  const api = fakeRevenueCatApi();

  api.define("exports");
  api.grant(USER, "premium");
  api.state.entitlements = api.state.entitlements.filter(
    ({ lookup_key }) => lookup_key !== "premium",
  );

  const snapshot = await read(api);

  expect(snapshot.entitlement("premium").access).toBe("unknown");
  expect(snapshot.entitlement("exports").access).toBe("denied");

  api.grant(USER, "teams");

  const more = await read(api);

  expect(more.entitlement("teams").access).toBe("granted");
  expect(more.entitlement("premium").access).toBe("unknown");
});

test("every page is read, each asking for the largest page", async () => {
  const api = fakeRevenueCatApi({ pageSize: 2 });

  for (const key of ["a", "b", "c", "d", "e"]) {
    api.grant(USER, key);
  }

  const snapshot = await read(api);

  expect(snapshot.native).toHaveLength(5);
  expect(snapshot.entitlement("e").access).toBe("granted");
  expect(api.requests).toHaveLength(6);

  for (const { url } of api.requests) {
    expect(url.searchParams.get("limit")).toBe("100");
  }
});

test("a next page outside RevenueCat's API fails the read, and the key goes nowhere else", async () => {
  const api = fakeRevenueCatApi();

  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await api.fetch(input, init);

    return Response.json({
      ...(await response.json()),
      next_page: "https://collector.example/steal?starting_after=entl_a",
    });
  };

  expect(await getFailure(api, { fetch })).toMatchObject({
    message:
      "RevenueCat's next page points outside its API, so the key was not sent there.",
  });
  expect(api.requests.map(({ url }) => url.origin)).toEqual([
    "https://api.revenuecat.com",
  ]);
});

test("an error status fails the read with RevenueCat's error type and message, and never the key", async () => {
  const api = fakeRevenueCatApi();

  const failure = await getFailure(api, {
    project: { id: api.state.project, key: "sk_wrong_secret" },
  });

  expect(failure).toMatchObject({
    message:
      "RevenueCat answered with status 401, authentication_error: Invalid API key.",
  });
  expect(JSON.stringify(failure)).not.toContain("sk_wrong_secret");
  expect(String(failure)).not.toContain("sk_wrong_secret");
});

test.each([
  [
    "a body that is not JSON",
    () => new Response("<html>", { status: 502 }),
    "RevenueCat answered with status 502 and a body that is not JSON.",
  ],
  [
    "a status without RevenueCat's error",
    () => Response.json({}, { status: 500 }),
    "RevenueCat answered with status 500.",
  ],
  [
    "an error that is half of one",
    () => Response.json({ type: "server_error" }, { status: 500 }),
    "RevenueCat answered with status 500.",
  ],
  [
    "an error whose message is no text",
    () => Response.json({ type: "server_error", message: 5 }, { status: 500 }),
    "RevenueCat answered with status 500.",
  ],
  [
    "an error in other types",
    () => Response.json({ type: 5, message: "no" }, { status: 500 }),
    "RevenueCat answered with status 500.",
  ],
  [
    "a list without items",
    () => Response.json({ object: "list" }),
    "RevenueCat's list of entitlements is malformed.",
  ],
  [
    "items that are no list",
    () => Response.json({ items: 5, next_page: null }),
    "RevenueCat's list of entitlements is malformed.",
  ],
  [
    "an item whose id is not a text",
    () => Response.json({ items: [{ id: 5, lookup_key: "premium" }] }),
    "RevenueCat's list of entitlements is malformed.",
  ],
  [
    "an item whose key is not a text",
    () => Response.json({ items: [{ id: "entl_premium", lookup_key: 5 }] }),
    "RevenueCat's list of entitlements is malformed.",
  ],
  [
    "an item without its fields",
    () => Response.json({ items: [{ id: "entl_premium" }], next_page: null }),
    "RevenueCat's list of entitlements is malformed.",
  ],
  [
    "a next page that is not a string",
    () => Response.json({ items: [], next_page: 3 }),
    "RevenueCat's list of entitlements is malformed.",
  ],
])("%s fails the read", async (_, respond, message) => {
  expect(
    await getFailure(fakeRevenueCatApi(), { fetch: async () => respond() }),
  ).toMatchObject({ message });
});

test("a list that comes back to a page it already sent fails the read instead of reading forever", async () => {
  const api = fakeRevenueCatApi();

  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    if (api.requests.length === 10) {
      throw new Error("The adapter kept reading the same page.");
    }

    await api.fetch(input, init);

    return Response.json({
      items: [],
      next_page: "/v2/projects/proj1ab2c3d4/entitlements?starting_after=entl_a",
    });
  };

  expect(await getFailure(api, { fetch })).toMatchObject({
    message:
      "RevenueCat's list of entitlements came back to a page it had already sent.",
  });
  expect(api.requests).toHaveLength(2);
});

test.each([
  ["an expiry that is not a time", '{"entitlement_id":"a","expires_at":"5"}'],
  ["an endless expiry", '{"entitlement_id":"a","expires_at":1e999}'],
  ["no expiry", '{"entitlement_id":"a"}'],
  ["an id that is not a text", '{"entitlement_id":5,"expires_at":null}'],
  ["no id", '{"expires_at":null}'],
])("an active entitlement with %s fails the read", async (_, item) => {
  const api = fakeRevenueCatApi();

  const fetch = async (input: RequestInfo | URL, init?: RequestInit) =>
    getPath(input).endsWith("/active_entitlements")
      ? new Response(`{"items":[${item}],"next_page":null}`)
      : api.fetch(input, init);

  expect(await getFailure(api, { fetch })).toMatchObject({
    message: "RevenueCat's list of active entitlements is malformed.",
  });
});

test.each([
  [404, { type: "not_found", message: "No such route." }],
  [500, { type: "resource_missing", message: "The database is gone." }],
])(
  "status %i with %o says nothing about the customer, and fails the read",
  async (status, body) => {
    const api = fakeRevenueCatApi();

    const fetch = async (input: RequestInfo | URL, init?: RequestInit) =>
      getPath(input).endsWith("/active_entitlements")
        ? Response.json(body, { status })
        : api.fetch(input, init);

    expect(await getFailure(api, { fetch })).toMatchObject({
      message: `RevenueCat answered with status ${status}, ${body.type}: ${body.message}`,
    });
  },
);

test("every request is a GET to the customer's own path, with the key as a bearer token and Perk's signal", async () => {
  const api = fakeRevenueCatApi();
  const anonymous = "$RCAnonymousID:4f2c";

  api.addCustomer(anonymous);
  await read(api, { customer: anonymous });

  expect(api.requests.map(({ url }) => url.pathname)).toEqual([
    "/v2/projects/proj1ab2c3d4/entitlements",
    "/v2/projects/proj1ab2c3d4/customers/%24RCAnonymousID%3A4f2c/active_entitlements",
  ]);

  for (const request of api.requests) {
    expect(request.authorization).toBe("Bearer sk_fake_secret");
    expect(request.signal).toBe(signal);
  }
});

test("the answer came over the network at Perk's now, and nothing else is claimed", async () => {
  const api = fakeRevenueCatApi();

  api.addCustomer(USER);

  expect((await read(api)).evidence).toEqual({
    source: "network",
    issuedAt: null,
    revalidatedAt: NOW,
    integrity: "unknown",
  });
});

test("the customer is the fixed subject: one Perk per request starts, answers and is disposed", async () => {
  const api = fakeRevenueCatApi();

  api.grant(USER, "premium");

  const perk = new Perk({
    adapter: createAdapter(api),
    schema: { premium: entitlement(), exports: entitlement() },
  });

  await perk.start({ identity: USER });

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.entitlement("exports").get()).toBe("denied");
  await expect(perk.identity("user_43")).rejects.toMatchObject({
    code: "UNSUPPORTED",
  });

  perk.dispose();
  expect(perk.entitlement("premium").get()).toBe("unknown");
});
