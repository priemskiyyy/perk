import { createFakeShop } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { CreemLike } from "src/types/CreemLike";
import type { CreemSubscriptionLike } from "src/types/CreemSubscriptionLike";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "trialing",
  paid: "active",
  leaving: "scheduled_cancel",
  late: "past_due",
  locked: "unpaid",
  ended: "canceled",
  refunded: "canceled",
  paused: "paused",
};

const createSubscription = (
  { state, start }: Life,
  end: Date,
): CreemSubscriptionLike => {
  const status = STATUS[state];

  return {
    status,
    mode: "prod",
    product: { id: "prod_1" },
    createdAt: start,
    currentPeriodEndDate: end,
    canceledAt: status === "canceled" ? end : null,
  };
};

export const createFakeCreem = (): FakeShop<CreemLike> =>
  createFakeShop((find) => ({
    customers: {
      listSubscriptions: async ({ id }) => {
        const life = find(id.slice("cust_".length));

        const items =
          life === undefined || life.end === null
            ? []
            : [createSubscription(life, life.end)];

        return { items, pagination: { nextPage: null } };
      },
      generateBillingLinks: async ({ customerId }) => ({
        customerPortalLink: `https://creem.test/${customerId}`,
      }),
    },
    transactions: {
      search: async ({ customerId }) => {
        const life = find(customerId.slice("cust_".length));

        const items =
          life === undefined || life.end !== null
            ? []
            : [
                {
                  status: "paid",
                  mode: "prod",
                  type: "payment",
                  createdAt: life.start.getTime(),
                },
              ];

        return { result: { items, pagination: { nextPage: null } } };
      },
    },
    products: {
      get: async ({ id }) => ({
        result: {
          name: id,
          status: "active",
          billingType: id === "prod_1" ? "recurring" : "onetime",
        },
      }),
    },
  }));
