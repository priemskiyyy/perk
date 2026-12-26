import { describe, expect, test } from "vitest";

import { creem } from "src/adapters/creem";
import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { createFakeCustomers } from "src/adapters/fakeCustomers.fixture";
import type { CreemSubscriptionLike } from "src/types/CreemSubscriptionLike";
import type { CreemTransactionLike } from "src/types/CreemTransactionLike";

const now = new Date("2026-06-01");
const start = new Date("2026-01-01");
const end = new Date("2026-06-20");
const past = new Date("2026-05-20");

const createSubscription = (
  subscription: Partial<CreemSubscriptionLike>,
): CreemSubscriptionLike => ({
  status: "active",
  mode: "prod",
  product: "month",
  createdAt: start,
  currentPeriodEndDate: end,
  ...subscription,
});

const createTransaction = (
  transaction: Partial<CreemTransactionLike>,
): CreemTransactionLike => ({
  status: "paid",
  mode: "prod",
  type: "payment",
  createdAt: start.getTime(),
  ...transaction,
});

const getPage = <TItem>(pages: readonly TItem[][], page: number) => ({
  items: pages[page - 1] ?? [],
  pagination: { nextPage: page < pages.length ? page + 1 : null },
});

const read = ({
  subscriptions = [],
  transactions = [],
}: {
  subscriptions?: Partial<CreemSubscriptionLike>[][];
  transactions?: Partial<CreemTransactionLike>[][];
}) => {
  const { client } = createFakeAdapters().shops.creem;

  return creem({
    sdk: {
      ...client,
      customers: {
        ...client.customers,
        listSubscriptions: async ({ pageNumber }) =>
          getPage(
            subscriptions.map((page) => page.map(createSubscription)),
            pageNumber,
          ),
      },
      transactions: {
        search: async ({ productId, pageNumber }) => ({
          result: getPage(
            productId === "life"
              ? transactions.map((page) => page.map(createTransaction))
              : [],
            pageNumber,
          ),
        }),
      },
    },
    webhook,
    customers: createFakeCustomers("cust_"),
    plans: { premium: { products: ["month"], once: ["life"] }, studio: null },
  }).read("ada", now);
};

describe("creem", () => {
  test("a subscription renews at the end of its period", async () => {
    expect(await read({ subscriptions: [[{}]] })).toEqual([
      {
        plan: "premium",
        status: "active",
        by: "purchase",
        ends: { at: end, then: "renews" },
        trouble: null,
        since: start,
        isTest: false,
      },
    ]);
  });

  test("a product is an id, a whole product, or stands among the items", async () => {
    const other = { product: "seats" };
    const items = [{}, { productId: "month" }];

    expect(
      await read({
        subscriptions: [
          [other, { ...other, items }, { product: { id: "month" } }],
        ],
      }),
    ).toHaveLength(2);
  });

  test("the last page counts as much as the first one", async () => {
    const old = { status: "canceled", canceledAt: past };

    expect(await read({ subscriptions: [[old], [old], [{}]] })).toMatchObject([
      { status: "active" },
    ]);
    expect(await read({ transactions: [[], [{}]] })).toMatchObject([
      { status: "active", ends: null },
    ]);
  });

  test.each([
    ["trialing", { by: "trial", ends: { at: end, then: "renews" } }],
    ["scheduled_cancel", { by: "purchase", ends: { at: end, then: "closes" } }],
    ["past_due", { ends: null, trouble: "payment" }],
  ])("%s is open", async (status, held) => {
    expect(await read({ subscriptions: [[{ status }]] })).toMatchObject([
      { status: "active", ...held },
    ]);
  });

  test("somebody who left in the middle of a period keeps it until its end", async () => {
    const left = { status: "scheduled_cancel", canceledAt: past };

    expect(await read({ subscriptions: [[left]] })).toMatchObject([
      { status: "active", ends: { at: end, then: "closes" } },
    ]);
  });

  test.each([
    ["unpaid", "payment"],
    ["expired", "payment"],
    ["paused", "paused"],
    ["canceled", "ended"],
  ])("%s is over because of %s", async (status, because) => {
    expect(
      await read({ subscriptions: [[{ status, currentPeriodEndDate: past }]] }),
    ).toMatchObject([{ status: "over", because, at: past }]);
  });

  test("a cancellation counts from its own day", async () => {
    expect(
      await read({
        subscriptions: [[{ status: "canceled", canceledAt: past }]],
      }),
    ).toMatchObject([{ at: past }]);
  });

  test("a word that Perk does not know is no answer", async () => {
    await expect(
      read({ subscriptions: [[{ status: "frozen" }]] }),
    ).rejects.toThrow('Creem says "frozen"');
    await expect(
      read({ transactions: [[{ status: "frozen" }]] }),
    ).rejects.toThrow('Creem says "frozen"');
  });

  test("what is paid once has no end, and an invoice of a subscription is not that", async () => {
    expect(await read({ transactions: [[{}]] })).toMatchObject([
      { status: "active", ends: null, since: start },
    ]);
    expect(await read({ transactions: [[{ type: "invoice" }]] })).toEqual([]);
  });

  test("a kind of payment that Perk does not know is no answer", async () => {
    await expect(
      read({ transactions: [[{ type: "installment" }]] }),
    ).rejects.toThrow('Creem says "installment"');
  });

  test.each([
    ["refunded", "over"],
    ["chargedBack", "over"],
    ["chargeback", "over"],
    ["partialRefund", "active"],
  ])("a payment that is %s is %s", async (status, expected) => {
    expect(await read({ transactions: [[{ status }]] })).toMatchObject([
      expected === "over"
        ? { status: "over", because: "refunded", at: null }
        : { status: "active" },
    ]);
  });

  test.each(["pending", "declined", "uncollectible", "canceled", "void"])(
    "a payment that is %s never came",
    async (status) => {
      expect(await read({ transactions: [[{ status }]] })).toEqual([]);
    },
  );

  test.each(["test", "sandbox"])("%s money is test money", async (mode) => {
    expect(
      await read({ subscriptions: [[{ mode }]], transactions: [[{ mode }]] }),
    ).toMatchObject([{ isTest: true }, { isTest: true }]);
  });

  test("a stranger there is nobody here, and somebody without an id there never paid", async () => {
    const { adapters, shops } = createFakeAdapters();
    const { toOwner, manage, read: ask } = adapters.creem;

    expect(await toOwner?.("creem/cust_stranger")).toBeNull();
    expect(await toOwner?.("creem/cust_ada")).toBe("ada");
    expect(await ask("stranger", now)).toEqual([]);
    expect(await manage?.("stranger")).toBeNull();
    expect(await manage?.("ada")).toBe("https://creem.test/cust_ada");
    expect(shops.creem.asked).toBe(0);
  });
});
