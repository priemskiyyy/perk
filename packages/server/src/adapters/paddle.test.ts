import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { createFakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { paddle } from "src/adapters/paddle";
import type { PaddleLike } from "src/types/PaddleLike";
import type { PaddleSubscriptionLike } from "src/types/PaddleSubscriptionLike";
import type { PaddleTransactionLike } from "src/types/PaddleTransactionLike";

type Adjustment = NonNullable<PaddleTransactionLike["adjustments"]>[number];

const now = new Date("2026-06-01");
const start = "2026-01-01T00:00:00.000Z";
const end = "2026-06-20T00:00:00.000Z";
const past = "2026-05-20T00:00:00.000Z";

const customers = createFakeCustomers("ctm_");

const plans = {
  premium: { products: ["month", "year"], once: ["life"] },
  studio: null,
};

const createSubscription = (
  subscription: Partial<PaddleSubscriptionLike>,
): PaddleSubscriptionLike => ({
  status: "active",
  createdAt: "2025-12-31T00:00:00.000Z",
  startedAt: start,
  nextBilledAt: end,
  pausedAt: null,
  canceledAt: null,
  currentBillingPeriod: { endsAt: end },
  scheduledChange: null,
  items: [{ price: { productId: "seats" } }, { price: { productId: "month" } }],
  ...subscription,
});

const createPrice = (
  productId: string,
  billingCycle: object | null = null,
) => ({ id: `pri_${productId}`, productId, billingCycle });

const createPart = (total: string, itemId = "txnitm_1") => ({
  type: "partial",
  itemId,
  amount: null,
  totals: { total },
});

const createTransaction = (
  transaction: Partial<PaddleTransactionLike>,
): PaddleTransactionLike => ({
  createdAt: start,
  items: [{ price: createPrice("life") }],
  details: {
    lineItems: [
      { id: "txnitm_1", priceId: "pri_life", totals: { total: "9900" } },
    ],
  },
  adjustments: [],
  ...transaction,
});

const createAdjustment = (adjustment: Partial<Adjustment>): Adjustment => ({
  action: "refund",
  status: "approved",
  type: "full",
  items: [],
  createdAt: past,
  ...adjustment,
});

const createShop = (client: Partial<PaddleLike>, isTest = false) =>
  paddle({
    sdk: { ...createFakeAdapters().shops.paddle.client, ...client },
    webhook,
    customers,
    plans,
    isTest,
  });

const read = ({
  subscriptions = [],
  transactions = [],
  isTest = false,
}: {
  subscriptions?: Partial<PaddleSubscriptionLike>[];
  transactions?: Partial<PaddleTransactionLike>[];
  isTest?: boolean;
}) =>
  createShop(
    {
      subscriptions: {
        list: async function* () {
          yield* subscriptions.map(createSubscription);
        },
      },
      transactions: {
        list: async function* () {
          yield* transactions.map(createTransaction);
        },
      },
    },
    isTest,
  ).read("ada", now);

describe("paddle", () => {
  test("a product is found among all that they pay for", async () => {
    expect(await read({ subscriptions: [{}] })).toEqual([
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

  test("without a period or a start the next bill and the first day count", async () => {
    const createdAt = "2025-12-31T00:00:00.000Z";
    const missing = { currentBillingPeriod: null, startedAt: null, createdAt };

    expect(await read({ subscriptions: [missing] })).toMatchObject([
      {
        ends: { at: new Date(end), then: "renews" },
        since: new Date(createdAt),
      },
    ]);
  });

  test.each(["cancel", "pause"])(
    "with a %s ahead it closes on that day",
    async (action) => {
      const at = "2026-06-10T00:00:00.000Z";
      const scheduledChange = { action, effectiveAt: at };

      expect(
        await read({ subscriptions: [{ scheduledChange }] }),
      ).toMatchObject([
        { status: "active", ends: { at: new Date(at), then: "closes" } },
      ]);
    },
  );

  test("a trial that they left is still a trial", async () => {
    const scheduledChange = { action: "cancel", effectiveAt: end };

    expect(
      await read({ subscriptions: [{ status: "trialing", scheduledChange }] }),
    ).toMatchObject([{ by: "trial", ends: { then: "closes" } }]);
  });

  test("a declined card has no end here, because Paddle still tries", async () => {
    expect(
      await read({ subscriptions: [{ status: "past_due" }] }),
    ).toMatchObject([{ status: "active", ends: null, trouble: "payment" }]);
  });

  test("a pause says when it began, and when it is over if that is known", async () => {
    const pause = { status: "paused", pausedAt: past };
    const scheduledChange = { action: "resume", effectiveAt: end };

    expect(
      await read({ subscriptions: [{ ...pause, scheduledChange }] }),
    ).toEqual([
      {
        plan: "premium",
        status: "over",
        because: "paused",
        at: new Date(past),
        returns: new Date(end),
      },
    ]);
    expect(await read({ subscriptions: [pause] })).toMatchObject([
      { because: "paused", returns: null },
    ]);
    expect(
      await read({
        subscriptions: [
          { ...pause, scheduledChange: { action: "cancel", effectiveAt: end } },
        ],
      }),
    ).toMatchObject([{ because: "paused", returns: null }]);
  });

  test("an old end says nothing while another one is open", async () => {
    const old = { status: "canceled", canceledAt: past };

    expect(await read({ subscriptions: [old, {}] })).toMatchObject([
      { status: "active" },
    ]);
    expect(await read({ subscriptions: [old] })).toMatchObject([
      { status: "over", because: "ended", at: new Date(past) },
    ]);
  });

  test("a word that Perk does not know is no answer, and only counts for what is sold", async () => {
    await expect(
      read({ subscriptions: [{ status: "frozen" }] }),
    ).rejects.toThrow('Paddle says "frozen"');
    expect(
      await read({
        subscriptions: [
          { status: "frozen", items: [{ price: { productId: "other" } }] },
        ],
      }),
    ).toEqual([]);
  });

  test("what is paid once has no end", async () => {
    expect(await read({ transactions: [{}] })).toMatchObject([
      { status: "active", by: "purchase", ends: null, since: new Date(start) },
    ]);
  });

  test("the payments of a subscription bring nothing of their own", async () => {
    expect(
      await read({
        transactions: [
          { items: [{ price: createPrice("life", {}) }] },
          { items: [{ price: createPrice("month") }] },
          { items: [{ price: null }] },
        ],
      }),
    ).toEqual([]);
  });

  test.each([
    ["a refund of all of it", [{}], "over"],
    ["a refund of a part", [{ type: "partial" }], "active"],
    [
      "a refund that nobody approved yet",
      [{ status: "pending_approval" }],
      "active",
    ],
    ["a credit", [{ action: "credit" }], "active"],
    ["a chargeback", [{ action: "chargeback" }], "over"],
    [
      "a chargeback that they won",
      [{ action: "chargeback" }, { action: "chargeback_reverse" }],
      "active",
    ],
    [
      "a chargeback after one that they won",
      [
        { action: "chargeback" },
        { action: "chargeback_reverse" },
        { action: "chargeback" },
      ],
      "over",
    ],
    [
      "a refund after a chargeback that Paddle itself calls reversed",
      [
        { action: "chargeback", status: "reversed" },
        { action: "chargeback_reverse" },
        {},
      ],
      "over",
    ],
    [
      "a refund before such a chargeback",
      [
        {},
        { action: "chargeback", status: "reversed" },
        { action: "chargeback_reverse" },
      ],
      "over",
    ],
    [
      "a refund before a chargeback that they won",
      [{}, { action: "chargeback" }, { action: "chargeback_reverse" }],
      "over",
    ],
    ["a warning of a chargeback", [{ action: "chargeback_warning" }], "active"],
  ])("%s", async (_, adjustments, status) => {
    const [held] = await read({
      transactions: [{ adjustments: adjustments.map(createAdjustment) }],
    });

    expect(held).toMatchObject(
      status === "over"
        ? { status, because: "refunded", at: new Date(past) }
        : { status },
    );
  });

  test.each([
    [
      "its only item as a whole, which Paddle calls partial",
      [{ type: "full", itemId: "txnitm_1", amount: null, totals: null }],
      "over",
    ],
    [
      "another item as a whole",
      [{ type: "full", itemId: "txnitm_2", amount: null, totals: null }],
      "active",
    ],
    [
      "all of it in two parts",
      [createPart("5000"), createPart("4900")],
      "over",
    ],
    ["not quite all", [createPart("5000"), createPart("4899")], "active"],
    [
      "as much, but of another item",
      [createPart("5000"), createPart("4900", "txnitm_2")],
      "active",
    ],
    [
      "an amount without totals",
      [{ ...createPart("0"), amount: "9900", totals: null }],
      "over",
    ],
  ])("a refund of %s", async (_, items, status) => {
    const adjustments = items.map((item) =>
      createAdjustment({ type: "partial", items: [item] }),
    );

    expect(await read({ transactions: [{ adjustments }] })).toMatchObject([
      { status },
    ]);
  });

  test("in one cart only what they gave back is over", async () => {
    const transaction = {
      items: [
        { price: createPrice("life") },
        { price: createPrice("sticker") },
      ],
      details: {
        lineItems: [
          { id: "txnitm_2", priceId: "pri_sticker", totals: { total: "500" } },
          { id: "txnitm_1", priceId: "pri_life", totals: { total: "9900" } },
        ],
      },
    };

    const giveBack = (itemId: string) => ({
      ...transaction,
      adjustments: [
        createAdjustment({
          type: "partial",
          items: [{ type: "full", itemId, amount: null, totals: null }],
        }),
      ],
    });

    expect(await read({ transactions: [giveBack("txnitm_1")] })).toMatchObject([
      { status: "over", because: "refunded" },
    ]);
    expect(await read({ transactions: [giveBack("txnitm_2")] })).toMatchObject([
      { status: "active" },
    ]);
  });

  test("it is over on the day when the last part went back, in whatever order they come", async () => {
    const later = "2026-05-28T00:00:00.000Z";

    const parts = [
      createAdjustment({ type: "partial", items: [createPart("4900")] }),
      createAdjustment({
        type: "partial",
        items: [createPart("5000")],
        createdAt: later,
      }),
    ];

    for (const adjustments of [parts, [...parts].reverse()]) {
      expect(await read({ transactions: [{ adjustments }] })).toMatchObject([
        { status: "over", at: new Date(later) },
      ]);
    }
  });

  test("what comes after the money is back changes neither the day nor the answer", async () => {
    const more = {
      action: "chargeback",
      createdAt: "2026-05-28T00:00:00.000Z",
    };

    const adjustments = [{}, more].map(createAdjustment);

    expect(await read({ transactions: [{ adjustments }] })).toMatchObject([
      { status: "over", at: new Date(past) },
    ]);
  });

  test.each([
    ["no amount", { ...createPart("0"), totals: null }],
    ["another line", createPart("9900", "txnitm_2")],
  ])("a part of %s is nothing, and hides no whole refund", async (_, item) => {
    const silent = createAdjustment({ type: "partial", items: [item] });

    expect(
      await read({ transactions: [{ adjustments: [silent] }] }),
    ).toMatchObject([{ status: "active" }]);
    expect(
      await read({
        transactions: [{ adjustments: [silent, createAdjustment({})] }],
      }),
    ).toMatchObject([{ status: "over" }]);
  });

  test("what cost nothing is only over when all of it was taken back", async () => {
    const details = {
      lineItems: [
        { id: "txnitm_1", priceId: "pri_life", totals: { total: "0" } },
      ],
    };

    expect(await read({ transactions: [{ details }] })).toMatchObject([
      { status: "active" },
    ]);
    expect(
      await read({
        transactions: [{ details, adjustments: [createAdjustment({})] }],
      }),
    ).toMatchObject([{ status: "over" }]);
  });

  test("without a word about the price of an item only a whole refund counts", async () => {
    const unpriced = {
      lineItems: [{ id: "txnitm_1", priceId: "pri_life", totals: null }],
    };

    for (const details of [null, unpriced]) {
      const readWith = (adjustment: Partial<Adjustment>) =>
        read({
          transactions: [
            { details, adjustments: [createAdjustment(adjustment)] },
          ],
        });

      expect(await readWith({})).toMatchObject([{ status: "over" }]);
      expect(
        await readWith({ type: "partial", items: [createPart("9900")] }),
      ).toMatchObject([{ status: "active" }]);
    }
  });

  test("it asks for every state, and for what was taken back", async () => {
    const { client } = createFakeAdapters().shops.paddle;
    const asked: object[] = [];

    await createShop({
      subscriptions: {
        list: (request) => {
          asked.push(request);

          return client.subscriptions.list(request);
        },
      },
      transactions: {
        list: (request) => {
          asked.push(request);

          return client.transactions.list(request);
        },
      },
    }).read("ada", now);

    expect(asked).toEqual([
      {
        customerId: ["ctm_ada"],
        status: ["active", "canceled", "past_due", "paused", "trialing"],
        perPage: 200,
      },
      {
        customerId: ["ctm_ada"],
        status: ["completed", "paid"],
        include: ["adjustment"],
        perPage: 30,
      },
    ]);
  });

  test("payments are only asked for when something is paid once", async () => {
    const { shops } = createFakeAdapters();

    const shop = paddle({
      sdk: shops.paddle.client,
      webhook,
      customers,
      plans: { premium: { products: ["month"] } },
    });

    await shop.read("ada", now);

    expect(shops.paddle.asked).toBe(1);
  });

  test("the sandbox is test money", async () => {
    expect(
      await read({ subscriptions: [{}], transactions: [{}], isTest: true }),
    ).toMatchObject([{ isTest: true }, { isTest: true }]);
  });

  test("a stranger there is nobody here, and somebody without an id there never paid", async () => {
    const { adapters, shops } = createFakeAdapters();
    const { toOwner, manage, read: ask } = adapters.paddle;

    expect(await toOwner?.("paddle/ctm_stranger")).toBeNull();
    expect(await toOwner?.("paddle/ctm_ada")).toBe("ada");
    expect(await ask("stranger", now)).toEqual([]);
    expect(await manage?.("stranger")).toBeNull();
    expect(await manage?.("ada")).toBe("https://paddle.test/ctm_ada");
    expect(shops.paddle.asked).toBe(0);
  });
});
