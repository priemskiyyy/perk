import { createFakeShop } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { DodoPaymentsSubscriptionLike } from "src/types/DodoPaymentsSubscriptionLike";

const TRIAL_DAYS = 10_000;

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "active",
  paid: "active",
  leaving: "active",
  late: "past_due",
  locked: "on_hold",
  ended: "cancelled",
  refunded: "cancelled",
  paused: "paused",
};

const createSubscription = (
  { state, start }: Life,
  end: Date,
): DodoPaymentsSubscriptionLike => {
  const status = STATUS[state];
  const at = end.toISOString();

  return {
    status,
    product_id: "prod_1",
    created_at: start.toISOString(),
    next_billing_date: at,
    trial_period_days: state === "trial" ? TRIAL_DAYS : 0,
    cancel_at_next_billing_date: state === "leaving",
    cancelled_at: status === "cancelled" ? at : null,
    paused_at: status === "paused" ? at : null,
  };
};

export const createFakeDodoPayments = (): FakeShop<DodoPaymentsLike> =>
  createFakeShop((find) => ({
    subscriptions: {
      list: async function* ({ customer_id }) {
        const life = find(customer_id.slice("cus_".length));

        if (life !== undefined && life.end !== null) {
          yield createSubscription(life, life.end);
        }
      },
    },
    payments: {
      list: async function* ({ customer_id }) {
        const life = find(customer_id.slice("cus_".length));

        if (life !== undefined && life.end === null) {
          yield {
            payment_id: "pay_1",
            created_at: life.start.toISOString(),
            subscription_ids: [],
          };
        }
      },
      retrieve: async () => ({ product_cart: null }),
    },
    products: {
      retrieve: async (name) => ({ name, is_recurring: name === "prod_1" }),
    },
    customers: {
      customerPortal: {
        create: async (customer) => ({
          link: `https://dodopayments.test/${customer}`,
        }),
      },
    },
  }));
