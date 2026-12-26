import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import {
  createLemonSqueezyBody,
  fakeNumbers,
} from "src/adapters/fakeLemonSqueezy.fixture";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";

const now = new Date("2026-06-01");
const start = "2026-01-01T00:00:00.000000Z";
const end = "2026-06-20T00:00:00.000000Z";
const past = "2026-05-20T00:00:00.000000Z";

const createSubscription = (attributes: object) => ({
  type: "subscriptions",
  id: "1",
  attributes: {
    status: "active",
    variant_id: 101,
    created_at: start,
    renews_at: end,
    trial_ends_at: null,
    ends_at: null,
    pause: null,
    test_mode: false,
    ...attributes,
  },
});

const createOrder = (attributes: object, variant_id = 103) => ({
  type: "orders",
  id: "7",
  attributes: {
    status: "paid",
    refunded_at: null,
    created_at: start,
    test_mode: false,
    first_order_item: { variant_id },
    ...attributes,
  },
});

const createShop = (answer: (request: Request) => Response) =>
  lemonsqueezy({
    apiKey: "key",
    webhook,
    customers: fakeNumbers,
    plans: { premium: { variants: ["101"], once: ["103"] }, studio: null },
    fetch: async (input, init) => answer(new Request(input, init)),
  });

const readBody = (body: unknown, status = 200) =>
  createShop(() => Response.json(body, { status })).read("ada", now);

const read = (...included: { type: string; id: string }[]) =>
  readBody(createLemonSqueezyBody(included));

describe("lemonsqueezy", () => {
  test("it asks once, about one customer, with the key", async () => {
    const asked: Request[] = [];

    await createShop((request) => {
      asked.push(request);

      return Response.json(createLemonSqueezyBody([]));
    }).read("ada", now);

    expect(asked.map(({ url }) => url)).toEqual([
      "https://api.lemonsqueezy.com/v1/customers/1815?include=subscriptions,orders",
    ]);
    expect(asked[0]?.headers.get("authorization")).toBe("Bearer key");
    expect(asked[0]?.headers.get("accept")).toBe("application/vnd.api+json");
  });

  test("a subscription is an order, too, and that one brings nothing for ever", async () => {
    expect(await read(createSubscription({}), createOrder({}, 101))).toEqual([
      {
        plan: "premium",
        status: "active",
        by: "purchase",
        ends: { at: new Date(end), then: "renews" },
        trouble: null,
        since: new Date(start),
        isTest: false,
      },
    ]);
  });

  test.each([
    [
      { status: "on_trial", trial_ends_at: past, renews_at: end },
      { by: "trial", ends: { at: new Date(past), then: "renews" } },
    ],
    [
      { status: "cancelled", ends_at: end },
      { by: "purchase", ends: { at: new Date(end), then: "closes" } },
    ],
    [
      { status: "cancelled", trial_ends_at: end, ends_at: end },
      { by: "trial", ends: { at: new Date(end), then: "closes" } },
    ],
    [
      { status: "cancelled", trial_ends_at: past, ends_at: end },
      { by: "purchase", ends: { at: new Date(end), then: "closes" } },
    ],
    [{ status: "past_due" }, { ends: null, trouble: "payment" }],
    [
      { status: "paused", pause: { mode: "free", resumes_at: end } },
      { by: "purchase", ends: null, trouble: null },
    ],
  ])("%o is open", async (attributes, held) => {
    expect(await read(createSubscription(attributes))).toMatchObject([
      { status: "active", ...held },
    ]);
  });

  test.each([
    [{ status: "unpaid" }, { because: "payment", at: null }],
    [
      { status: "unpaid", pause: { mode: "free" } },
      { because: "payment", at: null },
    ],
    [
      { status: "expired", ends_at: past },
      { because: "ended", at: new Date(past) },
    ],
    [
      { status: "expired", trial_ends_at: end, ends_at: past },
      { because: "ended", at: new Date(past) },
    ],
    [
      { status: "paused", pause: { mode: "void", resumes_at: end } },
      { because: "paused", returns: new Date(end) },
    ],
    [
      { status: "paused", pause: { mode: "void" } },
      { because: "paused", returns: null },
    ],
  ])("%o is over", async (attributes, held) => {
    expect(await read(createSubscription(attributes))).toMatchObject([
      { status: "over", ...held },
    ]);
  });

  test("a word that Perk does not know is no answer", async () => {
    await expect(
      read(createSubscription({ status: "frozen" })),
    ).rejects.toThrow('Lemon Squeezy says "frozen"');
    await expect(read(createOrder({ status: "frozen" }))).rejects.toThrow(
      'Lemon Squeezy says "frozen"',
    );
  });

  test("what is paid once has no end", async () => {
    expect(await read(createOrder({}))).toMatchObject([
      { status: "active", ends: null, since: new Date(start) },
    ]);
  });

  test.each([
    ["refunded", "over"],
    ["fraudulent", "over"],
    ["partial_refund", "active"],
  ])("an order that is %s is %s", async (status, expected) => {
    expect(
      await read(createOrder({ status, refunded_at: past })),
    ).toMatchObject([
      expected === "over"
        ? { status: "over", because: "refunded", at: new Date(past) }
        : { status: "active", ends: null },
    ]);
  });

  test.each(["pending", "failed"])(
    "an order that is %s never came through",
    async (status) => {
      expect(await read(createOrder({ status }))).toEqual([]);
    },
  );

  test("test money is test money", async () => {
    expect(
      await read(
        createSubscription({ test_mode: true }),
        createOrder({ test_mode: true }),
      ),
    ).toMatchObject([{ isTest: true }, { isTest: true }]);
  });

  test("a customer who bought nothing has nothing", async () => {
    expect(await read()).toEqual([]);
    expect(await readBody({}, 404)).toEqual([]);
  });

  test("what the customer does not say is asked for by its own link, page by page", async () => {
    const asked: string[] = [];
    const orders = "https://api.lemonsqueezy.com/v1/customers/1815/orders";
    const second = `${orders}?page%5Bnumber%5D=2`;

    const { data, included } = createLemonSqueezyBody([createSubscription({})]);
    const { subscriptions } = data.relationships;

    const pages = new Map<string, unknown>([
      [orders, { data: [], links: { next: second } }],
      [second, { data: [createOrder({})], links: {} }],
    ]);

    const held = await createShop(({ url }) => {
      asked.push(url);

      return Response.json(
        pages.get(url) ?? {
          data: { ...data, relationships: { orders: {}, subscriptions } },
          included,
        },
      );
    }).read("ada", now);

    expect(held).toMatchObject([
      { status: "active", ends: { then: "renews" } },
      { status: "active", ends: null },
    ]);
    expect(asked.slice(1)).toEqual([orders, second]);
  });

  test.each([
    ["is not there", () => Response.json({ data: [] }, { status: 404 })],
    ["moved away", () => Response.json({ data: [] }, { status: 300 })],
    ["is no list", () => Response.json({ data: null })],
    [
      "goes on at another place",
      () =>
        Response.json({
          data: [],
          links: { next: "https://elsewhere.test/v1/customers/1815/orders" },
        }),
    ],
  ])("a list that %s is no answer", async (_, answer) => {
    const { data } = createLemonSqueezyBody([]);

    const { read: ask } = createShop(({ url }) => {
      if (url.endsWith("/1815/orders")) {
        return answer();
      }

      if (!url.includes("?include=")) {
        return Response.json({ data: [] });
      }

      return Response.json({
        data: {
          ...data,
          relationships: { ...data.relationships, orders: {} },
        },
      });
    });

    await expect(ask("ada", now)).rejects.toThrow(
      "Lemon Squeezy did not say which orders this customer has.",
    );
  });

  test("a purchase of something without a name is no answer", async () => {
    await expect(
      read(createSubscription({ variant_id: null })),
    ).rejects.toThrow("Lemon Squeezy did not say what this customer bought.");
    await expect(read(createOrder({ first_order_item: null }))).rejects.toThrow(
      "Lemon Squeezy did not say what this customer bought.",
    );
  });

  test("a customer without a word about what they bought is no answer", async () => {
    await expect(readBody({ data: { attributes: {} } })).rejects.toThrow(
      "Lemon Squeezy did not say which subscriptions this customer has.",
    );
  });

  test("an answer that leaves out a part of it is none", async () => {
    const body = createLemonSqueezyBody([createSubscription({})]);

    await expect(readBody({ ...body, included: [] })).rejects.toThrow(
      "Lemon Squeezy left out some of the subscriptions of this customer.",
    );
  });

  test.each([300, 503])(
    "status %i is an outage, also with a customer in it",
    async (status) => {
      await expect(
        readBody(createLemonSqueezyBody([]), status),
      ).rejects.toThrow(`status ${status}`);
    },
  );

  test("an answer without a customer is an outage, and not nobody", async () => {
    await expect(readBody({})).rejects.toThrow("not with a customer");
  });

  test.each([401, 429, 503])("status %i is an outage", async (status) => {
    await expect(readBody({ errors: [] }, status)).rejects.toThrow(
      `status ${status}`,
    );
  });

  test("a number there is not an owner here, and an owner stays one", async () => {
    const {
      toOwner,
      manage,
      read: ask,
    } = createFakeAdapters().adapters.lemonsqueezy;

    expect(await toOwner?.("lemonsqueezy/1815")).toBe("ada");
    expect(await toOwner?.("lemonsqueezy/1816")).toBeNull();
    expect(await toOwner?.("1815")).toBe("1815");
    expect(await ask("stranger", now)).toEqual([]);
    expect(await manage?.("stranger")).toBeNull();
  });

  test("the portal is theirs, and there is none before the first subscription", async () => {
    const portal = "https://store.lemonsqueezy.com/billing?signature=1";

    const manage = (body: unknown, status = 200) =>
      createShop(() => Response.json(body, { status })).manage?.("ada");

    expect(await manage(createLemonSqueezyBody([], portal))).toBe(portal);
    expect(await manage(createLemonSqueezyBody([]))).toBeNull();
    expect(await manage({}, 404)).toBeNull();
    await expect(manage({}, 503)).rejects.toThrow("status 503");
  });
});
