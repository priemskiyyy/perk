import { describe, expect, test } from "vitest";

import { dodopayments } from "src/adapters/dodopayments";
import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { DodoPaymentsPaymentLike } from "src/types/DodoPaymentsPaymentLike";
import type { DodoPaymentsSubscriptionLike } from "src/types/DodoPaymentsSubscriptionLike";

const now = new Date("2026-06-01");
const start = "2026-01-01T00:00:00.000Z";
const end = "2026-06-20T00:00:00.000Z";
const past = "2026-05-20T00:00:00.000Z";

const createSubscription = (
  subscription: Partial<DodoPaymentsSubscriptionLike>,
): DodoPaymentsSubscriptionLike => ({
  status: "active",
  product_id: "month",
  created_at: start,
  next_billing_date: end,
  trial_period_days: 0,
  cancel_at_next_billing_date: false,
  ...subscription,
});

const createPayment = (
  payment: Partial<DodoPaymentsPaymentLike>,
): DodoPaymentsPaymentLike => ({
  payment_id: "pay_1",
  created_at: start,
  subscription_ids: [],
  ...payment,
});

const createShop = (client: Partial<DodoPaymentsLike>, isTest = false) =>
  dodopayments({
    sdk: { ...createFakeAdapters().shops.dodopayments.client, ...client },
    webhook,
    customers: fakeCustomers,
    plans: { premium: { products: ["month"], once: ["life"] }, studio: null },
    isTest,
  });

const read = ({
  subscriptions = [],
  payments = [],
  cart = null,
  isTest = false,
}: {
  subscriptions?: Partial<DodoPaymentsSubscriptionLike>[];
  payments?: Partial<DodoPaymentsPaymentLike>[];
  cart?: { product_id: string }[] | null;
  isTest?: boolean;
}) =>
  createShop(
    {
      subscriptions: {
        list: async function* () {
          yield* subscriptions.map(createSubscription);
        },
      },
      payments: {
        list: async function* ({ product_id }) {
          yield* product_id === "life" ? payments.map(createPayment) : [];
        },
        retrieve: async () => ({ product_cart: cart }),
      },
    },
    isTest,
  ).read("ada", now);

describe("dodopayments", () => {
  test("a subscription renews on its next date", async () => {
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

  test.each([
    [151, "purchase"],
    [152, "trial"],
  ])("a trial of %i days from January is a %s in June", async (days, by) => {
    expect(
      await read({ subscriptions: [{ trial_period_days: days }] }),
    ).toMatchObject([{ status: "active", by }]);
  });

  test("somebody who left keeps it until the next date", async () => {
    expect(
      await read({ subscriptions: [{ cancel_at_next_billing_date: true }] }),
    ).toMatchObject([{ ends: { at: new Date(end), then: "closes" } }]);
  });

  test("in the days of grace it is open, with a word about the card", async () => {
    expect(
      await read({ subscriptions: [{ status: "past_due" }] }),
    ).toMatchObject([{ status: "active", ends: null, trouble: "payment" }]);
  });

  test("on hold is a card that was declined, unless they asked for a pause", async () => {
    const hold = { status: "on_hold", next_billing_date: past };

    expect(await read({ subscriptions: [hold] })).toMatchObject([
      { status: "over", because: "payment", at: new Date(past) },
    ]);
    expect(
      await read({ subscriptions: [{ ...hold, paused_at: start }] }),
    ).toMatchObject([
      { status: "over", because: "paused", at: new Date(start) },
    ]);
  });

  test("a pause and an end of theirs have a day, also when only the next date is told", async () => {
    const paused = { status: "paused", next_billing_date: past };

    expect(
      await read({ subscriptions: [{ ...paused, paused_at: start }] }),
    ).toMatchObject([{ because: "paused", at: new Date(start) }]);
    expect(await read({ subscriptions: [paused] })).toMatchObject([
      { because: "paused", at: new Date(past) },
    ]);
    expect(
      await read({
        subscriptions: [{ status: "cancelled", next_billing_date: past }],
      }),
    ).toMatchObject([{ because: "ended", at: new Date(past) }]);
  });

  test("an old pause closes nothing that runs again, and a trial opens nothing that is on hold", async () => {
    expect(await read({ subscriptions: [{ paused_at: past }] })).toMatchObject([
      { status: "active" },
    ]);
    expect(
      await read({
        subscriptions: [{ status: "on_hold", trial_period_days: 152 }],
      }),
    ).toMatchObject([{ status: "over", because: "payment" }]);
  });

  test.each(["cancelled", "expired"])("%s is over", async (status) => {
    expect(
      await read({ subscriptions: [{ status, cancelled_at: past }] }),
    ).toMatchObject([
      {
        status: "over",
        because: "ended",
        at: status === "cancelled" ? new Date(past) : null,
      },
    ]);
  });

  test.each(["pending", "failed"])("%s never had it", async (status) => {
    expect(await read({ subscriptions: [{ status }] })).toEqual([]);
  });

  test("a word that Perk does not know is no answer", async () => {
    await expect(
      read({ subscriptions: [{ status: "frozen" }] }),
    ).rejects.toThrow('Dodo Payments says "frozen"');
  });

  test("what is paid once has no end", async () => {
    expect(await read({ payments: [{}] })).toMatchObject([
      { status: "active", ends: null, since: new Date(start) },
    ]);
  });

  test("a payment of a subscription brings what else was in the same cart, and nothing more", async () => {
    const payments = [{ subscription_ids: ["sub_1"] }];
    const cart = [{ product_id: "sticker" }, { product_id: "life" }];

    expect(await read({ payments, cart })).toMatchObject([
      { status: "active", ends: null, since: new Date(start) },
    ]);
    expect(await read({ payments, cart: [{ product_id: "sticker" }] })).toEqual(
      [],
    );
    expect(await read({ payments, cart: null })).toEqual([]);
  });

  test("it asks for the first page by its number, because their SDK would skip the second one", async () => {
    const { client } = createFakeAdapters().shops.dodopayments;
    const asked: object[] = [];

    await createShop({
      subscriptions: {
        list: (request) => {
          asked.push(request);

          return client.subscriptions.list(request);
        },
      },
      payments: {
        ...client.payments,
        list: (request) => {
          asked.push(request);

          return client.payments.list(request);
        },
      },
    }).read("ada", now);

    expect(asked).toEqual([
      { customer_id: "cus_ada", page_number: 0, page_size: 100 },
      {
        customer_id: "cus_ada",
        product_id: "life",
        status: "succeeded",
        page_number: 0,
        page_size: 100,
      },
    ]);
  });

  test.each([
    ["a refund of all of it", { refund_status: "full" }, "over"],
    ["a refund of a part", { refund_status: "partial" }, "active"],
    ["a dispute that is lost", { dispute_status: "dispute_lost" }, "over"],
    [
      "a dispute that is given up",
      { dispute_status: "dispute_accepted" },
      "over",
    ],
    ["a dispute that runs", { dispute_status: "dispute_opened" }, "active"],
    ["a dispute that is won", { dispute_status: "dispute_won" }, "active"],
  ])("%s", async (_, payment, status) => {
    expect(await read({ payments: [payment] })).toMatchObject([
      status === "over"
        ? { status, because: "refunded", at: null }
        : { status },
    ]);
  });

  test("their test mode is test money", async () => {
    const paid = { subscriptions: [{}], payments: [{}], isTest: true };

    expect(await read(paid)).toMatchObject([
      { isTest: true },
      { isTest: true },
    ]);
  });

  test("a stranger there is nobody here, and somebody without an id there never paid", async () => {
    const { adapters, shops } = createFakeAdapters();
    const { toOwner, manage, read: ask } = adapters.dodopayments;

    expect(await toOwner?.("dodopayments/cus_stranger")).toBeNull();
    expect(await toOwner?.("dodopayments/cus_ada")).toBe("ada");
    expect(await ask("stranger", now)).toEqual([]);
    expect(await manage?.("stranger")).toBeNull();
    expect(await manage?.("ada")).toBe("https://dodopayments.test/cus_ada");
    expect(shops.dodopayments.asked).toBe(0);
  });
});
