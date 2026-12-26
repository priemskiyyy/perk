import { Paddle } from "@paddle/paddle-node-sdk";
import { createPolar } from "@polar-sh/sdk/2026-10";
import Chargebee from "chargebee";
import { Creem } from "creem";
import DodoPayments from "dodopayments";
import Stripe from "stripe";
import { afterEach, describe, expect, test, vi } from "vitest";

import { chargebee } from "src/adapters/chargebee";
import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { webhook } from "src/adapters/fakeAdapters.fixture";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { paddle } from "src/adapters/paddle";
import { polar } from "src/adapters/polar";
import { stripe } from "src/adapters/stripe";
import { stubFetch } from "src/adapters/stubFetch.fixture";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

const now = new Date("2026-06-01T00:00:00.000Z");
const start = new Date("2026-01-01T00:00:00.000Z");
const end = new Date("2026-06-20T00:00:00.000Z");

const toSeconds = (date: Date) => date.getTime() / 1_000;

const common = { webhook, customers: fakeCustomers };
const plans = { premium: { products: ["month"], once: ["life"] } };

type Answers = Readonly<Record<string, (search: URLSearchParams) => object>>;

type Shop = {
  create: () => ServerEntitlementAdapter;
  read: Answers;
  held: readonly object[];
  portal: Answers;
  missing: () => Response;
};

const active = {
  plan: "premium",
  status: "active",
  since: start,
  ends: { at: end, then: "renews" },
};

const forEver = {
  plan: "premium",
  status: "active",
  since: start,
  ends: null,
};

const createStripeSubscription = (id: string, product: string) => ({
  id,
  object: "subscription",
  status: "active",
  livemode: true,
  start_date: toSeconds(start),
  cancel_at: null,
  cancel_at_period_end: false,
  ended_at: null,
  items: {
    object: "list",
    data: [{ price: { product }, current_period_end: toSeconds(end) }],
  },
});

const createPolarSubscription = (product: string) => ({
  id: `sub_${product}`,
  product_id: product,
  status: "canceled",
  started_at: start.toISOString(),
  current_period_end: end.toISOString(),
  cancel_at_period_end: false,
  ended_at: start.toISOString(),
});

const createPaddlePrice = (product: string, isOnce: boolean) => ({
  id: `pri_${product}`,
  product_id: product,
  status: "active",
  billing_cycle: isOnce ? null : { interval: "month", frequency: 1 },
  unit_price: { amount: "900", currency_code: "EUR" },
  quantity: { minimum: 1, maximum: 1 },
});

const createPaddleSubscription = (product: string) => ({
  id: `sub_${product}`,
  status: "active",
  customer_id: "cus_ada",
  created_at: start.toISOString(),
  started_at: start.toISOString(),
  billing_cycle: { interval: "month", frequency: 1 },
  current_billing_period: {
    starts_at: start.toISOString(),
    ends_at: end.toISOString(),
  },
  scheduled_change: null,
  items: [
    {
      status: "active",
      quantity: 1,
      price: createPaddlePrice(product, false),
      product: { id: product, name: product, status: "active" },
    },
  ],
});

const createPaddleTransaction = (product: string) => ({
  id: `txn_${product}`,
  status: "completed",
  customer_id: "cus_ada",
  created_at: start.toISOString(),
  items: [
    {
      price_id: `pri_${product}`,
      quantity: 1,
      price: createPaddlePrice(product, true),
    },
  ],
  details: {
    tax_rates_used: [],
    line_items: [
      {
        id: "txnitm_1",
        price_id: `pri_${product}`,
        quantity: 1,
        totals: { subtotal: "900", discount: "0", tax: "0", total: "900" },
        unit_totals: { subtotal: "900", discount: "0", tax: "0", total: "900" },
        product: { id: product, name: product, status: "active" },
      },
    ],
  },
  payments: [],
  adjustments: [],
});

const createPaddlePages =
  (path: string, [first, second]: readonly [object, object]) =>
  (search: URLSearchParams) => ({
    data: [search.has("after") ? second : first],
    meta: {
      pagination: {
        per_page: 1,
        has_more: !search.has("after"),
        next: `https://api.paddle.com${path}?after=first`,
        estimated_total: 2,
      },
    },
  });

const createCreemPages =
  (items: readonly [object, object]) => (search: URLSearchParams) => {
    const page = Number(search.get("page_number") ?? 1);

    return {
      items: items.slice(page - 1, page),
      pagination: {
        total_records: 2,
        total_pages: 2,
        current_page: page,
        next_page: page === 1 ? 2 : null,
        prev_page: page === 1 ? null : 1,
      },
    };
  };

const createCreemSubscription = (product: string) => ({
  id: `sub_${product}`,
  mode: "prod",
  object: "subscription",
  product,
  customer: "cus_ada",
  collection_method: "charge_automatically",
  status: "active",
  current_period_end_date: end.toISOString(),
  canceled_at: null,
  created_at: start.toISOString(),
  updated_at: start.toISOString(),
});

const createCreemTransaction = (id: string, status: string) => ({
  id,
  mode: "prod",
  object: "transaction",
  amount: 900,
  currency: "EUR",
  type: "payment",
  status,
  customer: "cus_ada",
  created_at: start.getTime(),
});

const createDodoPages =
  (items: readonly [object, object]) => (search: URLSearchParams) => {
    const page = Number(search.get("page_number"));

    return { items: items.slice(page, page + 1) };
  };

const createDodoSubscription = (product: string) => ({
  subscription_id: `sub_${product}`,
  product_id: product,
  status: "active",
  created_at: start.toISOString(),
  next_billing_date: end.toISOString(),
  trial_period_days: 0,
  cancel_at_next_billing_date: false,
});

const createChargebeeSubscription = (price: string) => ({
  subscription: {
    id: `sub_${price}`,
    status: "active",
    started_at: toSeconds(start),
    current_term_end: toSeconds(end),
    subscription_items: [{ item_price_id: price, item_type: "plan" }],
    object: "subscription",
  },
  customer: { id: "cus_ada", auto_collection: "on", net_term_days: 0 },
});

const SHOPS = {
  stripe: {
    create: () =>
      stripe({
        ...common,
        sdk: new Stripe("sk_test_1", {
          httpClient: Stripe.createFetchHttpClient(),
          maxNetworkRetries: 0,
        }),
        plans: { premium: { products: ["month"] } },
      }),
    read: {
      "/v1/subscriptions": (search) => ({
        object: "list",
        url: "/v1/subscriptions",
        has_more: !search.has("starting_after"),
        data: [
          search.has("starting_after")
            ? createStripeSubscription("sub_2", "month")
            : createStripeSubscription("sub_1", "seats"),
        ],
      }),
    },
    held: [active],
    portal: {
      "/v1/billing_portal/sessions": () => ({
        object: "billing_portal.session",
        url: "https://portal",
      }),
    },
    missing: () =>
      Response.json(
        {
          error: {
            type: "invalid_request_error",
            code: "resource_missing",
            message: "No such product: 'month'",
            param: "id",
          },
        },
        { status: 404 },
      ),
  },
  polar: {
    create: () =>
      polar({
        webhook,
        sdk: createPolar({ accessToken: "polar_1" }),
        plans: { premium: { benefit: "ben_1", products: ["month"] } },
      }),
    read: {
      "/v1/customers/external/ada/state": () => ({
        active_subscriptions: [],
        granted_benefits: [],
      }),
      "/v1/subscriptions/": (search) => ({
        items: [
          createPolarSubscription(
            search.get("page") === "2" ? "month" : "seats",
          ),
        ],
        pagination: { total_count: 2, max_page: 2 },
      }),
    },
    held: [{ plan: "premium", status: "over", because: "ended", at: start }],
    portal: {
      "/v1/customer-sessions/": () => ({
        customer_portal_url: "https://portal",
      }),
    },
    missing: () =>
      Response.json({
        items: [],
        pagination: { total_count: 0, max_page: 0 },
      }),
  },
  paddle: {
    create: () => paddle({ ...common, sdk: new Paddle("pdl_live_1"), plans }),
    read: {
      "/subscriptions": createPaddlePages("/subscriptions", [
        createPaddleSubscription("seats"),
        createPaddleSubscription("month"),
      ]),
      "/transactions": createPaddlePages("/transactions", [
        createPaddleTransaction("seats"),
        createPaddleTransaction("life"),
      ]),
    },
    held: [active, forEver],
    portal: {
      "/customers/cus_ada/portal-sessions": () => ({
        data: {
          id: "cpls_1",
          customer_id: "cus_ada",
          urls: { general: { overview: "https://portal" }, subscriptions: [] },
          created_at: start.toISOString(),
        },
        meta: { request_id: "req_1" },
      }),
    },
    missing: () =>
      Response.json(
        {
          error: {
            type: "request_error",
            code: "not_found",
            detail: "Entity month not found",
            documentation_url: "https://developer.paddle.com",
          },
          meta: { request_id: "req_1" },
        },
        { status: 404 },
      ),
  },
  creem: {
    create: () =>
      creem({ ...common, sdk: new Creem({ apiKey: "creem_1" }), plans }),
    read: {
      "/v1/customers/cus_ada/subscriptions": createCreemPages([
        createCreemSubscription("seats"),
        createCreemSubscription("month"),
      ]),
      "/v1/transactions/search": createCreemPages([
        createCreemTransaction("tran_1", "declined"),
        createCreemTransaction("tran_2", "paid"),
      ]),
    },
    held: [active, forEver],
    portal: {
      "/v1/customers/billing": () => ({
        customer_portal_link: "https://portal",
        expires_at: end.toISOString(),
      }),
    },
    missing: () =>
      Response.json(
        {
          trace_id: "trace_1",
          status: 404,
          error: "Not Found",
          message: ["Product not found"],
          timestamp: start.getTime(),
        },
        { status: 404 },
      ),
  },
  dodopayments: {
    create: () =>
      dodopayments({
        ...common,
        sdk: new DodoPayments({ bearerToken: "dodo_1", maxRetries: 0 }),
        plans,
      }),
    read: {
      "/subscriptions": createDodoPages([
        createDodoSubscription("seats"),
        createDodoSubscription("month"),
      ]),
      "/payments": createDodoPages([
        {
          payment_id: "pay_1",
          created_at: start.toISOString(),
          subscription_ids: [],
          refund_status: "full",
        },
        {
          payment_id: "pay_2",
          created_at: start.toISOString(),
          subscription_ids: [],
          refund_status: null,
        },
      ]),
    },
    held: [active, forEver],
    portal: {
      "/customers/cus_ada/customer-portal/session": () => ({
        link: "https://portal",
      }),
    },
    missing: () =>
      Response.json(
        { code: "NOT_FOUND", message: "Product not found" },
        { status: 404 },
      ),
  },
  chargebee: {
    create: () =>
      chargebee({
        ...common,
        webhook: { secrets: ["perk:a long password"] },
        sdk: new Chargebee({
          site: "acme",
          apiKey: "cb_1",
          enableValidation: true,
        }),
        plans: { premium: { prices: ["month"] } },
      }),
    read: {
      "/api/v2/subscriptions": (search) =>
        search.has("offset")
          ? { list: [createChargebeeSubscription("month")] }
          : {
              list: [createChargebeeSubscription("seats")],
              next_offset: '["1","2"]',
            },
    },
    held: [active],
    portal: {
      "/api/v2/portal_sessions": () => ({
        portal_session: { id: "p", access_url: "https://portal" },
      }),
    },
    missing: () =>
      Response.json(
        {
          message: "month not found",
          type: "invalid_request",
          api_error_code: "resource_not_found",
          http_status_code: 404,
        },
        { status: 404 },
      ),
  },
} satisfies Record<string, Shop>;

const send = (answers: Answers) =>
  stubFetch(({ path, search }) => {
    const answer = answers[path];

    return answer === undefined
      ? Response.json({ path }, { status: 418 })
      : Response.json(answer(search));
  });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(Object.entries<Shop>(SHOPS))(
  "%s, asked with their own SDK",
  (_, { create, read, held, portal, missing }) => {
    test("what stands on the second page counts", async () => {
      send(read);

      expect(await create().read("ada", now)).toMatchObject(held);
    });

    test("where they cancel", async () => {
      send(portal);

      expect(await create().manage?.("ada")).toBe("https://portal");
    });

    test("what is not there is told, and no outage", async () => {
      stubFetch(missing);

      expect(await create().check?.()).toContainEqual(
        expect.stringMatching(/has no (product|price) month/),
      );
    });

    test.each([401, 429, 500, 503])(
      "status %i is an outage, and nobody loses anything",
      async (status) => {
        const answer = {
          error: { type: "api_error", code: "down" },
          http_status_code: status,
        };

        stubFetch(() => Response.json(answer, { status }));

        await expect(create().read("ada", now)).rejects.toThrow();
        await expect(create().check?.()).rejects.toThrow();
      },
    );

    test("an answer that is no JSON is an outage", async () => {
      stubFetch(() => new Response("<html>", { status: 502 }));

      await expect(create().read("ada", now)).rejects.toThrow();
    });
  },
);
