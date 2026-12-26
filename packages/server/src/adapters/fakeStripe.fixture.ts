import { createFakeShop } from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { StripeLike } from "src/types/StripeLike";
import { SECOND } from "src/utils/constants/time";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "trialing",
  paid: "active",
  leaving: "active",
  late: "past_due",
  locked: "unpaid",
  ended: "canceled",
  refunded: "canceled",
  paused: "paused",
};

const toSeconds = (date: Date) => Math.floor(date.getTime() / SECOND);

export const createFakeStripe = (): FakeShop<StripeLike> =>
  createFakeShop((find) => ({
    subscriptions: {
      list: async function* ({ customer }) {
        const life = find(customer.slice(4));

        if (life === undefined || life.end === null) {
          return;
        }

        const status = STATUS[life.state];
        const end = toSeconds(life.end);

        yield {
          status,
          livemode: true,
          items: {
            data: [{ price: { product: "prod_1" }, current_period_end: end }],
          },
          start_date: toSeconds(life.start),
          cancel_at: null,
          cancel_at_period_end: life.state === "leaving",
          ended_at: status === "canceled" ? end : null,
        };
      },
    },
    products: {
      retrieve: async (id) => ({ name: id, active: true }),
    },
    billingPortal: {
      sessions: {
        create: async ({ customer }) => ({
          url: `https://stripe.test/${customer}`,
        }),
      },
    },
  }));
