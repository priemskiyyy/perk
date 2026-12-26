import {
  createFakeFetch,
  createFakeShop,
  FAR,
} from "src/adapters/fakeShop.fixture";
import type { FakeShop, Life } from "src/adapters/fakeShop.fixture";
import type { ShopCustomers } from "src/types/ShopCustomers";

const ADA = "1815";

const STATUS: Readonly<Record<Life["state"], string>> = {
  trial: "on_trial",
  paid: "active",
  leaving: "cancelled",
  late: "past_due",
  locked: "unpaid",
  ended: "expired",
  refunded: "expired",
  paused: "paused",
};

const createOrder = ({ start }: Life, variant_id: number) => ({
  type: "orders",
  id: "7",
  attributes: {
    status: "paid",
    refunded_at: null,
    created_at: start,
    test_mode: false,
    first_order_item: { variant_id },
  },
});

const createSubscription = ({ state, start, end }: Life) => ({
  type: "subscriptions",
  id: "1",
  attributes: {
    status: STATUS[state],
    variant_id: 101,
    created_at: start,
    renews_at: end,
    trial_ends_at: state === "trial" ? end : null,
    ends_at: state === "leaving" || state === "ended" ? end : null,
    pause: state === "paused" ? { mode: "void", resumes_at: FAR } : null,
    test_mode: false,
  },
});

export const createLemonSqueezyBody = (
  included: { type: string; id: string }[],
  customer_portal: string | null = null,
) => {
  const list = (name: string) => ({
    data: included
      .filter(({ type }) => type === name)
      .map(({ type, id }) => ({ type, id })),
  });

  return {
    data: {
      type: "customers",
      attributes: { urls: { customer_portal } },
      relationships: {
        orders: list("orders"),
        subscriptions: list("subscriptions"),
      },
    },
    included,
  };
};

const listIncluded = (life: Life) => {
  if (life.end === null) {
    return [createOrder(life, 103)];
  }

  return [createSubscription(life), createOrder(life, 101)];
};

export const createFakeLemonSqueezy = (): FakeShop<typeof fetch> =>
  createFakeShop((find) =>
    createFakeFetch(({ url }) => {
      const id = new URL(url).pathname.split("/").at(-1) ?? "";
      const life = find(id === ADA ? "ada" : id);

      if (life === undefined) {
        return Response.json({}, { status: 404 });
      }

      return Response.json(
        createLemonSqueezyBody(
          listIncluded(life),
          `https://lemonsqueezy.test/${id}`,
        ),
      );
    }),
  );

export const fakeNumbers: ShopCustomers = {
  idOf: async (owner) => (owner === "ada" ? ADA : null),
  ownerOf: async (id) => (id === ADA ? "ada" : null),
};
