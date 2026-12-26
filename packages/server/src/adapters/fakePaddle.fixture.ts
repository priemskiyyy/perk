import { createFakeShop, FAR } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { PaddleLike } from "src/types/PaddleLike";
import type { PaddleSubscriptionLike } from "src/types/PaddleSubscriptionLike";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "trialing",
  paid: "active",
  leaving: "active",
  late: "past_due",
  locked: "canceled",
  ended: "canceled",
  refunded: "canceled",
  paused: "paused",
};

const createChange = (state: Life["state"], end: Date) => {
  if (state === "leaving") {
    return { action: "cancel", effectiveAt: end.toISOString() };
  }

  if (state === "paused") {
    return { action: "resume", effectiveAt: FAR.toISOString() };
  }

  return null;
};

const createSubscription = (
  { state, start }: Life,
  end: Date,
): PaddleSubscriptionLike => {
  const status = STATUS[state];
  const at = end.toISOString();
  const isOpen = status !== "canceled" && status !== "paused";

  return {
    status,
    createdAt: start.toISOString(),
    startedAt: start.toISOString(),
    nextBilledAt: isOpen ? at : null,
    currentBillingPeriod: isOpen ? { endsAt: at } : null,
    canceledAt: status === "canceled" ? at : null,
    pausedAt: status === "paused" ? at : null,
    scheduledChange: createChange(state, end),
    items: [{ price: { productId: "prod_1" } }],
  };
};

export const createFakePaddle = (): FakeShop<PaddleLike> =>
  createFakeShop((find) => ({
    subscriptions: {
      list: async function* ({ customerId: [customer = ""] }) {
        const life = find(customer.slice("ctm_".length));

        if (life !== undefined && life.end !== null) {
          yield createSubscription(life, life.end);
        }
      },
    },
    transactions: {
      list: async function* ({ customerId: [customer = ""] }) {
        const life = find(customer.slice("ctm_".length));

        if (life !== undefined && life.end === null) {
          const createdAt = life.start.toISOString();

          yield {
            createdAt,
            items: [
              {
                price: {
                  id: "pri_1",
                  productId: "life_1",
                  billingCycle: null,
                },
              },
            ],
            details: null,
            adjustments: [],
          };
        }
      },
    },
    products: {
      get: async (name) => ({ name, status: "active", prices: null }),
    },
    customerPortalSessions: {
      create: async (customer) => ({
        urls: { general: { overview: `https://paddle.test/${customer}` } },
      }),
    },
  }));
