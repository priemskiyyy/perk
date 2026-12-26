import { createFakeShop, FAR } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { ChargebeeLike } from "src/types/ChargebeeLike";
import type { ChargebeeSubscriptionLike } from "src/types/ChargebeeSubscriptionLike";
import { SECOND } from "src/utils/constants/time";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "in_trial",
  paid: "active",
  leaving: "non_renewing",
  late: "active",
  locked: "cancelled",
  ended: "cancelled",
  refunded: "cancelled",
  paused: "paused",
};

const toSeconds = (date: Date) => Math.floor(date.getTime() / SECOND);

const createDates = (
  { state }: Life,
  end: Date,
): Partial<ChargebeeSubscriptionLike> => {
  const at = toSeconds(end);

  if (state === "paused") {
    return { pause_date: at, resume_date: toSeconds(FAR) };
  }

  if (state === "trial") {
    return { trial_end: at };
  }

  if (state === "paid" || state === "late") {
    return { current_term_end: at };
  }

  return { current_term_end: at, cancelled_at: at };
};

const createSubscription = (
  life: Life,
  end: Date,
): ChargebeeSubscriptionLike => ({
  status: STATUS[life.state],
  subscription_items: [{ item_price_id: "month" }],
  started_at: toSeconds(life.start),
  due_invoices_count: life.state === "late" ? 1 : 0,
  ...(life.state === "locked" ? { cancel_reason: "not_paid" } : {}),
  ...createDates(life, end),
});

export const createFakeChargebee = (): FakeShop<ChargebeeLike> =>
  createFakeShop((find) => ({
    subscription: {
      list: async ({ customer_id }) => {
        const life = find(customer_id.is);

        if (life === undefined || life.end === null) {
          return { list: [] };
        }

        return {
          list: [
            {
              subscription: createSubscription(life, life.end),
              customer: { auto_collection: "on" },
            },
          ],
        };
      },
    },
    itemPrice: {
      retrieve: async (name) => ({ item_price: { name, status: "active" } }),
    },
    portalSession: {
      create: async ({ customer }) => ({
        portal_session: {
          access_url: `https://chargebee.test/${customer.id}`,
        },
      }),
    },
  }));
