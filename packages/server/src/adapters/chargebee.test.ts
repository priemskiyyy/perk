import { describe, expect, test } from "vitest";

import { chargebee } from "src/adapters/chargebee";
import { createFakeAdapters } from "src/adapters/fakeAdapters.fixture";
import { createFakeCustomers } from "src/adapters/fakeCustomers.fixture";
import type { ChargebeeLike } from "src/types/ChargebeeLike";
import type { ChargebeeSubscriptionLike } from "src/types/ChargebeeSubscriptionLike";

const now = new Date("2026-06-01");
const start = new Date("2026-01-01");
const end = new Date("2026-06-20");
const soon = new Date("2026-06-10");
const past = new Date("2026-05-20");

const toSeconds = (date: Date) => date.getTime() / 1_000;

const createSubscription = (
  subscription: Partial<ChargebeeSubscriptionLike>,
): ChargebeeSubscriptionLike => ({
  status: "active",
  subscription_items: [{ item_price_id: "seats" }, { item_price_id: "month" }],
  created_at: toSeconds(start),
  current_term_end: toSeconds(end),
  ...subscription,
});

const createShop = (client: Partial<ChargebeeLike>, isTest = false) =>
  chargebee({
    sdk: { ...createFakeAdapters().shops.chargebee.client, ...client },
    webhook: { secrets: ["perk:a long password"] },
    plans: { premium: { prices: ["month", "old"] }, studio: null },
    isTest,
  });

const read = (
  subscriptions: Partial<ChargebeeSubscriptionLike>[],
  {
    auto_collection = "on",
    net_term_days = 0,
    isTest = false,
  }: {
    auto_collection?: string;
    net_term_days?: number;
    isTest?: boolean;
  } = {},
) =>
  createShop(
    {
      subscription: {
        list: async () => ({
          list: subscriptions.map((one) => ({
            subscription: createSubscription(one),
            customer: { auto_collection, net_term_days },
          })),
        }),
      },
    },
    isTest,
  ).read("ada", now);

const fail = (http_status_code: number) => {
  throw Object.assign(new Error("It is down."), { http_status_code });
};

describe("chargebee", () => {
  test("a price is found among all that they pay for", async () => {
    expect(await read([{}])).toEqual([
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

  test("it began when it started, and not when it was made", async () => {
    const started = new Date("2026-05-20");

    expect(await read([{ started_at: toSeconds(started) }])).toMatchObject([
      { since: started },
    ]);
  });

  test("the plan of an older catalog counts, too", async () => {
    expect(
      await read([{ plan_id: "old", subscription_items: [] }]),
    ).toMatchObject([{ status: "active" }]);
  });

  test("every page is read", async () => {
    const asked: object[] = [];

    const held = await createShop({
      subscription: {
        list: async (request) => {
          asked.push(request);

          return {
            list: [
              {
                subscription: createSubscription({
                  status: request.offset === undefined ? "cancelled" : "active",
                }),
                customer: { auto_collection: "on" },
              },
            ],
            ...(request.offset === undefined ? { next_offset: "2" } : {}),
          };
        },
      },
    }).read("ada", now);

    expect(held).toMatchObject([{ status: "active" }]);
    expect(asked).toEqual([
      { customer_id: { is: "ada" }, limit: 100 },
      { customer_id: { is: "ada" }, limit: 100, offset: "2" },
    ]);
  });

  test("a trial ends on its own day", async () => {
    expect(
      await read([{ status: "in_trial", trial_end: toSeconds(soon) }]),
    ).toMatchObject([{ by: "trial", ends: { at: soon, then: "renews" } }]);
  });

  test.each([
    ["somebody who left", { status: "non_renewing" }, end],
    [
      "a cancellation ahead",
      { status: "in_trial", cancelled_at: toSeconds(soon) },
      soon,
    ],
    ["a pause ahead", { pause_date: toSeconds(soon) }, soon],
    [
      "both, and the first one counts",
      { cancelled_at: toSeconds(end), pause_date: toSeconds(soon) },
      soon,
    ],
  ])("%s keeps it until then", async (_, subscription, at) => {
    expect(await read([subscription])).toMatchObject([
      { status: "active", ends: { at, then: "closes" } },
    ]);
  });

  test("one that moved to another site is over since then", async () => {
    expect(
      await read([{ status: "transferred", cancelled_at: toSeconds(past) }]),
    ).toMatchObject([{ status: "over", because: "ended", at: past }]);
  });

  test("an old date on one that runs again says nothing", async () => {
    const old = {
      cancelled_at: toSeconds(past),
      pause_date: toSeconds(past),
      cancel_reason: "not_paid",
    };

    expect(await read([old])).toMatchObject([
      { status: "active", ends: { at: end, then: "renews" } },
    ]);
  });

  test("an invoice that waits for a card is a trouble, and one that they pay by hand is none", async () => {
    const due = { due_invoices_count: 1 };
    const troubled = [{ status: "active", ends: null, trouble: "payment" }];
    const calm = [{ status: "active", trouble: null }];

    expect(await read([due])).toMatchObject(troubled);
    expect(await read([due], { auto_collection: "off" })).toMatchObject(calm);
    expect(await read([{ ...due, auto_collection: "off" }])).toMatchObject(
      calm,
    );
    expect(
      await read([{ ...due, auto_collection: "on" }], {
        auto_collection: "off",
      }),
    ).toMatchObject(troubled);
  });

  test("an invoice with days to pay it is a trouble once they are over", async () => {
    const before = { due_since: toSeconds(new Date("2026-05-03")) };
    const over = { due_since: toSeconds(new Date("2026-05-02")) };

    const readDue = (
      subscription: Partial<ChargebeeSubscriptionLike>,
      net_term_days: number,
    ) => read([{ due_invoices_count: 1, ...subscription }], { net_term_days });

    const calm = [{ trouble: null }];
    const troubled = [{ trouble: "payment" }];

    expect(await readDue({ ...before, net_term_days: 30 }, 0)).toMatchObject(
      calm,
    );
    expect(await readDue({ ...over, net_term_days: 30 }, 0)).toMatchObject(
      troubled,
    );
    expect(await readDue(before, 30)).toMatchObject(calm);
    expect(await readDue(over, 30)).toMatchObject(troubled);
    expect(await readDue({ ...before, net_term_days: 0 }, 30)).toMatchObject(
      troubled,
    );
  });

  test.each([
    ["not_paid", "payment"],
    ["no_card", "payment"],
    ["fraud_review_failed", "ended"],
    [undefined, "ended"],
  ])("cancelled with %s is %s", async (cancel_reason, because) => {
    expect(
      await read([
        {
          status: "cancelled",
          cancelled_at: toSeconds(past),
          ...(cancel_reason === undefined ? {} : { cancel_reason }),
        },
      ]),
    ).toMatchObject([{ status: "over", because, at: past }]);
  });

  test("an invoice that waits opens nothing that is cancelled", async () => {
    const cancelled = { status: "cancelled", cancelled_at: toSeconds(past) };

    expect(await read([{ ...cancelled, due_invoices_count: 1 }])).toMatchObject(
      [{ status: "over", because: "ended" }],
    );
  });

  test("a pause says when it began, and when it is over", async () => {
    const pause = { status: "paused", pause_date: toSeconds(past) };

    expect(
      await read([{ ...pause, resume_date: toSeconds(end) }]),
    ).toMatchObject([
      { status: "over", because: "paused", at: past, returns: end },
    ]);
  });

  test("one of the future is nothing yet, and an unknown word is no answer", async () => {
    expect(await read([{ status: "future" }])).toEqual([]);
    await expect(read([{ status: "frozen" }])).rejects.toThrow(
      'Chargebee says "frozen"',
    );
  });

  test("a test site is test money", async () => {
    expect(await read([{}], { isTest: true })).toMatchObject([
      { isTest: true },
    ]);
  });

  test("a customer there has the id of an owner here, unless you say who is who", async () => {
    const { adapters, shops } = createFakeAdapters();

    const mapped = chargebee({
      sdk: shops.chargebee.client,
      webhook: { secrets: ["perk:a long password"] },
      customers: createFakeCustomers("cb_"),
      plans: { premium: { prices: ["month"] } },
    });

    expect(await adapters.chargebee.toOwner?.("chargebee/ada")).toBe("ada");
    expect(await adapters.chargebee.manage?.("ada")).toBe(
      "https://chargebee.test/ada",
    );
    expect(await mapped.toOwner?.("chargebee/cb_ada")).toBe("ada");
    expect(await mapped.toOwner?.("cb_ada")).toBe("cb_ada");
    expect(await mapped.toOwner?.("chargebee/cb_stranger")).toBeNull();
    expect(await mapped.manage?.("ada")).toBe("https://chargebee.test/cb_ada");
    expect(await mapped.manage?.("stranger")).toBeNull();
  });

  test("the portal of nobody is none, and an outage is an outage", async () => {
    const manage = (status: number) =>
      createShop({
        portalSession: { create: async () => fail(status) },
      }).manage?.("ada");

    expect(await manage(404)).toBeNull();
    await expect(manage(503)).rejects.toThrow("It is down.");
  });

  test("a price that nobody new can buy, and one that is not there", async () => {
    const check = (retrieve: ChargebeeLike["itemPrice"]["retrieve"]) =>
      createShop({ itemPrice: { retrieve } }).check?.();

    expect(
      await check(async (name) => ({ item_price: { name, status: "active" } })),
    ).toEqual([]);
    expect(
      await check(async (name) =>
        name === "old"
          ? fail(404)
          : { item_price: { name: "Monthly", status: "archived" } },
      ),
    ).toEqual([
      expect.stringContaining('premium: "Monthly" (month) is not on sale'),
      expect.stringContaining("premium: Chargebee has no product old."),
    ]);
    await expect(check(async () => fail(503))).rejects.toThrow("It is down.");
  });
});
