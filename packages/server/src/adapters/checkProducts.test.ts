import { describe, expect, test } from "vitest";

import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";
import { paddle } from "src/adapters/paddle";
import type { CreemLike } from "src/types/CreemLike";
import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { PaddleLike } from "src/types/PaddleLike";

const { shops } = createFakeAdapters();

const plans = {
  premium: { products: ["month"], once: ["life"] },
  studio: null,
};

const common = { webhook, customers: fakeCustomers, plans };

const checkPaddle = (get: PaddleLike["products"]["get"]) =>
  paddle({
    ...common,
    sdk: { ...shops.paddle.client, products: { get } },
  }).check?.();

const checkDodo = (retrieve: DodoPaymentsLike["products"]["retrieve"]) =>
  dodopayments({
    ...common,
    sdk: { ...shops.dodopayments.client, products: { retrieve } },
  }).check?.();

const checkCreem = (get: CreemLike["products"]["get"]) =>
  creem({
    ...common,
    sdk: { ...shops.creem.client, products: { get } },
  }).check?.();

const checkLemon = (answer: (id: string) => Response) =>
  lemonsqueezy({
    ...common,
    apiKey: "key",
    plans: { premium: { variants: ["101"], once: ["103"] } },
    fetch: async (input) =>
      answer(new URL(new Request(input).url).pathname.split("/").at(-1) ?? ""),
  }).check?.();

const createVariant = (category: string, status = "published") =>
  Response.json({
    data: { attributes: { name: "Default", status } },
    included: [{ type: "prices", attributes: { category } }],
  });

const fail = (fields: object) => {
  throw Object.assign(new Error("It is down."), fields);
};

const ONCE_FOR_A_SUBSCRIPTION =
  "is no product that is paid once, so nobody gets it for ever.";

const SUBSCRIPTION_FOR_ONCE = "is no subscription, so it never opens anything.";

describe("what every shop says about the products", () => {
  test("nothing is wrong", async () => {
    expect(
      await checkPaddle(async (id) => ({
        name: id,
        status: "active",
        prices: [
          { status: "active", billingCycle: id === "life" ? null : {} },
          { status: "archived", billingCycle: id === "life" ? {} : null },
        ],
      })),
    ).toEqual([]);
    expect(
      await checkDodo(async (id) => ({ is_recurring: id === "month" })),
    ).toEqual([]);
    expect(
      await checkCreem(async ({ id }) => ({
        result: {
          name: id,
          status: "active",
          billingType: id === "month" ? "recurring" : "onetime",
        },
      })),
    ).toEqual([]);
    expect(
      await checkLemon((id) =>
        createVariant(id === "101" ? "subscription" : "one_time"),
      ),
    ).toEqual([]);
  });

  test("a product that does not say how it is paid is not complained about", async () => {
    const answer = () =>
      Response.json({
        data: { attributes: { name: "Default", status: "published" } },
      });

    expect(await checkLemon(answer)).toEqual([]);
  });

  test("a product of Paddle may be sold in both ways, and an old price sells nothing", async () => {
    const both = [
      { status: "active", billingCycle: {} },
      { status: "active", billingCycle: null },
    ];

    const old = [
      { status: "archived", billingCycle: {} },
      { status: "archived", billingCycle: null },
    ];

    const checkPrices = (prices: typeof both) =>
      checkPaddle(async (name) => ({ name, status: "active", prices }));

    expect(await checkPrices(both)).toEqual([]);
    expect(await checkPrices(old)).toEqual([
      expect.stringContaining(SUBSCRIPTION_FOR_ONCE),
      expect.stringContaining(ONCE_FOR_A_SUBSCRIPTION),
    ]);
  });

  test("a product without a name is called by its id", async () => {
    const troubles = await checkDodo(async (id) =>
      id === "month"
        ? { name: "Pro", is_recurring: false }
        : { is_recurring: true },
    );

    expect(troubles).toEqual([
      expect.stringContaining('premium: "Pro" (month) is no subscription'),
      expect.stringContaining('premium: "life" (life) is no product'),
    ]);
  });

  test("a subscription where one pays once, and the other way round", async () => {
    const wrong = (once: string, subscription: string) => [
      expect.stringContaining(`premium: "${subscription}`),
      expect.stringContaining(`premium: "${once}`),
    ];

    const troubles = [
      await checkPaddle(async (id) => ({
        name: id,
        status: "active",
        prices: [{ status: "active", billingCycle: id === "life" ? {} : null }],
      })),
      await checkDodo(async (name) => ({
        name,
        is_recurring: name === "life",
      })),
      await checkCreem(async ({ id }) => ({
        result: {
          name: id,
          status: "active",
          billingType: id === "month" ? "onetime" : "recurring",
        },
      })),
    ];

    for (const found of troubles) {
      expect(found).toEqual(wrong("life", "month"));
      expect(found?.[0]).toContain(SUBSCRIPTION_FOR_ONCE);
      expect(found?.[1]).toContain(ONCE_FOR_A_SUBSCRIPTION);
    }

    expect(
      await checkLemon((id) =>
        createVariant(id === "101" ? "one_time" : "subscription"),
      ),
    ).toEqual([
      expect.stringContaining('premium: "Default" (101) is no subscription'),
      expect.stringContaining('premium: "Default" (103) is no product that'),
    ]);
  });

  test("a product that nobody new can buy, and one that is not there", async () => {
    const archived = [
      expect.stringContaining("(month) is not on sale"),
      expect.stringContaining("has no product life."),
    ];

    expect(
      await checkPaddle(async (id) =>
        id === "life"
          ? fail({ status: 404 })
          : { name: id, status: "archived", prices: null },
      ),
    ).toEqual(archived);
    expect(
      await checkCreem(async ({ id }) =>
        id === "life"
          ? fail({ statusCode: 404 })
          : {
              result: {
                name: id,
                status: "archived",
                billingType: "recurring",
              },
            },
      ),
    ).toEqual(archived);
    expect(
      await checkDodo(async (id) =>
        id === "life" ? fail({ status: 404 }) : { is_recurring: true },
      ),
    ).toEqual(archived.slice(1));
    expect(
      await checkLemon((id) =>
        id === "103"
          ? Response.json({}, { status: 404 })
          : createVariant("subscription", "draft"),
      ),
    ).toEqual([
      expect.stringContaining('"Default" (101) is not on sale'),
      expect.stringContaining("Lemon Squeezy has no product 103."),
    ]);
  });

  test.each([
    ["an outage", 503, { data: { attributes: { name: "Default" } } }],
    ["a way elsewhere", 300, { data: { attributes: { name: "Default" } } }],
    ["nothing", 200, {}],
  ])(
    "%s of Lemon Squeezy is no word about a product",
    async (_, status, body) => {
      await expect(
        checkLemon(() => Response.json(body, { status })),
      ).rejects.toThrow(
        `answered with status ${status}, and not with a variant`,
      );
    },
  );

  test("what the shop does not say is no trouble", async () => {
    expect(
      await checkPaddle(async (name) => ({
        name,
        status: "active",
        prices: null,
      })),
    ).toEqual([]);
    expect(
      await checkLemon(() =>
        Response.json({ data: { attributes: { name: "Default" } } }),
      ),
    ).toEqual([]);
  });

  test("an outage says nothing about the products", async () => {
    await expect(checkPaddle(() => fail({ status: 503 }))).rejects.toThrow(
      "It is down.",
    );
    await expect(checkDodo(() => fail({ status: 401 }))).rejects.toThrow(
      "It is down.",
    );
    await expect(checkCreem(() => fail({ statusCode: 500 }))).rejects.toThrow(
      "It is down.",
    );
    await expect(
      checkLemon(() => Response.json({}, { status: 500 })),
    ).rejects.toThrow("status 500");
  });
});
