import { createWebhook } from "@priemskiyyy/dock/testing";
import { Relay } from "@priemskiyyy/relay";
import { memory as createJobs } from "@priemskiyyy/relay/testing";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";
import { describe, expect, test } from "vitest";

import { createFakeAdapters } from "src/adapters/fakeAdapters.fixture";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

type Name = keyof ReturnType<typeof createFakeAdapters>["shops"];

const wake = async (name: Name, event: { type: string; data: object }) => {
  const { shops, adapters } = createFakeAdapters();
  const jobs = createJobs();

  const perk = new PerkServer({
    schema: {},
    plans: { free: {}, premium: {} },
    store: memory<MemoryTransaction>(),
    now: jobs.now,
    adapters: { shop: adapters[name] },
  });

  const relay = new Relay({ store: jobs, jobs: { perk: perk.jobs } });
  const worker = relay.worker({ perk: { changed: async () => {} } });

  const request = await createWebhook(adapters[name].sender, {
    ...event,
    id: "evt_1",
    at: new Date(await jobs.now()),
  });

  const { status } = await relay.jobs.perk.shop(request);

  await jobs.advanceTo("1h", () => worker.drain());

  return { status, asked: [...shops[name].answers.keys()] };
};

const stripe = { customer: "cus_ada" };
const paddle = { customer_id: "ctm_ada" };
const dodo = { customer: { customer_id: "cus_ada" } };
const creem = { customer: { id: "cust_ada" } };
const lemon = { attributes: { customer_id: 1815 } };

const EVENTS: readonly [Name, string, object][] = [
  ["adapty", "subscription_renewed", { customer_user_id: "ada" }],
  ["polar", "customer.state_changed", { external_id: "ada" }],
  ["polar", "order.refunded", { customer: { external_id: "ada" } }],
  ["revenuecat", "EXPIRATION", { app_user_id: "ada" }],
  ["revenuecat", "TRANSFER", { transferred_from: ["ada"] }],
  ["stripe", "customer.subscription.deleted", stripe],
  ["stripe", "invoice.paid", stripe],
  ["stripe", "invoice.payment_failed", stripe],
  ["stripe", "entitlements.active_entitlement_summary.updated", stripe],
  ["paddle", "subscription.canceled", paddle],
  ["paddle", "transaction.completed", paddle],
  ["paddle", "adjustment.updated", paddle],
  ["dodopayments", "subscription.on_hold", dodo],
  ["dodopayments", "payment.succeeded", dodo],
  ["dodopayments", "refund.succeeded", dodo],
  ["creem", "subscription.scheduled_cancel", creem],
  ["creem", "checkout.completed", creem],
  ["creem", "refund.created", { customer: "cust_ada" }],
  ["creem", "dispute.created", { transaction: { customer: "cust_ada" } }],
  ["chargebee", "payment_failed", { customer: { id: "ada" } }],
  [
    "chargebee",
    "subscription_cancelled",
    { subscription: { customer_id: "ada" } },
  ],
  ["lemonsqueezy", "subscription_payment_failed", lemon],
  ["lemonsqueezy", "order_refunded", lemon],
];

describe("a webhook is a reason to look at whoever it is about", () => {
  test.each(EVENTS)("%s: %s", async (name, type, data) => {
    expect(await wake(name, { type, data })).toEqual({
      status: 200,
      asked: ["ada"],
    });
  });

  test.each([
    ["paddle", "product.updated", { id: "pro_1" }],
    ["dodopayments", "dispute.lost", { payment_id: "pay_1" }],
    ["creem", "credits.granted", creem],
    ["lemonsqueezy", "order_created", { attributes: { customer_id: null } }],
    ["revenuecat", "RENEWAL", { app_user_id: "" }],
    ["revenuecat", "RENEWAL", { app_user_id: "a".repeat(301) }],
  ] satisfies [Name, string, object][])(
    "%s: %s is about nobody",
    async (name, type, data) => {
      expect(await wake(name, { type, data })).toEqual({
        status: 200,
        asked: [],
      });
    },
  );
});
