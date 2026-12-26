import { describe, expect, test } from "vitest";

import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { stripe } from "src/adapters/stripe";
import type { StripeLike } from "src/types/StripeLike";
import type { StripeSubscriptionLike } from "src/types/StripeSubscriptionLike";

const now = new Date("2026-06-01");
const start = new Date("2026-01-01");
const end = new Date("2026-06-20");

const toSeconds = (date: Date) => date.getTime() / 1_000;

const createSubscription = (
  subscription: Partial<StripeSubscriptionLike>,
): StripeSubscriptionLike => ({
  status: "active",
  livemode: true,
  items: {
    data: [
      { price: { product: "seats" }, current_period_end: 0 },
      {
        price: { product: { id: "month" } },
        current_period_end: toSeconds(end),
      },
    ],
  },
  start_date: toSeconds(start),
  cancel_at: null,
  cancel_at_period_end: false,
  ended_at: null,
  ...subscription,
});

const read = (...subscriptions: Partial<StripeSubscriptionLike>[]) => {
  const { shops } = createFakeAdapters();

  const sdk: StripeLike = {
    ...shops.stripe.client,
    subscriptions: {
      list: async function* () {
        yield* subscriptions.map(createSubscription);
      },
    },
  };

  const plans = { premium: { products: ["month", "year"] }, studio: null };

  return stripe({ sdk, webhook, customers: fakeCustomers, plans }).read(
    "ada",
    now,
  );
};

describe("stripe", () => {
  test("a product is found among all that they pay for", async () => {
    expect(await read({})).toMatchObject([
      { plan: "premium", ends: { at: end, then: "renews" }, since: start },
    ]);
  });

  test("a date to cancel at is the end", async () => {
    const at = new Date("2026-06-10");

    expect(await read({ cancel_at: toSeconds(at) })).toMatchObject([
      { ends: { at, then: "closes" } },
    ]);
  });

  test("a declined card has no end here, because Stripe does not say one", async () => {
    expect(await read({ status: "past_due" })).toMatchObject([
      { status: "active", ends: null, trouble: "payment" },
    ]);
  });

  test.each([
    ["cancellation_requested", "ended"],
    ["payment_failed", "payment"],
    ["payment_disputed", "refunded"],
  ])("canceled with %s is %s", async (reason, because) => {
    expect(
      await read({
        status: "canceled",
        ended_at: toSeconds(start),
        cancellation_details: { reason },
      }),
    ).toMatchObject([{ status: "over", because, at: start }]);
  });

  test.each([
    ["pause_requested", "paused"],
    ["first_payment_failure", "payment"],
    ["final_payment_failure", "payment"],
  ])("paused by %s is %s", async (type, because) => {
    const paused = {
      transitioned_at: toSeconds(start),
      subscription: { type },
    };

    expect(
      await read({ status: "paused", status_details: { paused } }),
    ).toMatchObject([{ status: "over", because, at: start }]);
  });

  test("an old pause closes nothing that runs again", async () => {
    const paused = {
      transitioned_at: toSeconds(start),
      subscription: { type: "final_payment_failure" },
    };

    expect(await read({ status_details: { paused } })).toMatchObject([
      { status: "active" },
    ]);
  });

  test.each([
    ["canceled", "ended"],
    ["paused", "paused"],
  ])(
    "%s without a day of its own is over since the end of its period",
    async (status, because) => {
      const items = {
        data: [
          {
            price: { product: "month" },
            current_period_end: toSeconds(start),
          },
        ],
      };

      expect(await read({ status, items })).toMatchObject([
        { status: "over", because, at: start },
      ]);
    },
  );

  test("the period of an unpaid one runs on, so nobody knows when it ended", async () => {
    expect(await read({ status: "unpaid" })).toMatchObject([
      { because: "payment", at: null },
    ]);
  });

  test("an old end says nothing while another one is open, and the latest end counts", async () => {
    const old = { status: "canceled", ended_at: toSeconds(start) };
    const last = { status: "canceled", ended_at: toSeconds(now) };

    expect(await read(old, {}, last)).toMatchObject([{ status: "active" }]);
    expect(await read(old, last)).toMatchObject([{ at: now }]);
  });

  test("a payment that never came through is nothing", async () => {
    expect(await read({ status: "incomplete" })).toEqual([]);
    expect(await read({ status: "incomplete_expired" })).toEqual([]);
  });

  test("a word that Perk does not know is no answer", async () => {
    await expect(read({ status: "frozen" })).rejects.toThrow(
      'Stripe says "frozen"',
    );
  });

  test("test money is test money", async () => {
    expect(await read({ livemode: false })).toMatchObject([{ isTest: true }]);
  });

  test("a stranger there is nobody here, and somebody without an id there never paid", async () => {
    const { adapters, shops } = createFakeAdapters();
    const { toOwner, manage, read: ask } = adapters.stripe;

    expect(await toOwner?.("stripe/cus_stranger")).toBeNull();
    expect(await toOwner?.("stripe/cus_ada")).toBe("ada");
    expect(await ask("stranger", now)).toEqual([]);
    expect(await manage?.("stranger")).toBeNull();
    expect(await manage?.("ada")).toBe("https://stripe.test/cus_ada");
    expect(shops.stripe.asked).toBe(0);
  });
});
