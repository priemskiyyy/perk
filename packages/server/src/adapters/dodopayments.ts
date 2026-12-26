import { standard as createSender } from "@priemskiyyy/dock/standard";

import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { DodoPaymentsOptions } from "src/types/DodoPaymentsOptions";
import type { DodoPaymentsPaymentLike } from "src/types/DodoPaymentsPaymentLike";
import type { DodoPaymentsSubscriptionLike } from "src/types/DodoPaymentsSubscriptionLike";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopPlan } from "src/types/ShopPlan";
import { toDate } from "src/utils/common/toDate";
import { DODO_PAYMENTS_STATES } from "src/utils/constants/states";
import { DAY } from "src/utils/constants/time";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";
import { checkProducts } from "src/utils/internal/checkProducts";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { listOnce } from "src/utils/internal/listOnce";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Dodo Payments";
const PREFIX = "dodopayments/";
const PAGES = { page_number: 0, page_size: 100 };

const LOST_DISPUTES: readonly (string | null | undefined)[] = [
  "dispute_lost",
  "dispute_accepted",
];

type Context = { isTest: boolean; now: Date };

const getState = (
  {
    status,
    created_at,
    trial_period_days,
    paused_at = null,
  }: DodoPaymentsSubscriptionLike,
  now: Date,
) => {
  const state = readStatus(NAME, DODO_PAYMENTS_STATES, status);

  if (state === "locked" && paused_at !== null) {
    return "paused";
  }

  const start = toDate(created_at)?.getTime() ?? 0;
  const isTrial = start + trial_period_days * DAY > now.getTime();

  return state === "paid" && isTrial ? "trial" : state;
};

const getEnd = ({
  status,
  cancelled_at,
  paused_at,
  next_billing_date,
}: DodoPaymentsSubscriptionLike) => {
  if (status === "cancelled") {
    return toDate(cancelled_at) ?? toDate(next_billing_date);
  }

  if (status === "paused" || status === "on_hold") {
    return toDate(paused_at) ?? toDate(next_billing_date);
  }

  return toDate(next_billing_date);
};

const createSubscriptionPurchase = (
  subscription: DodoPaymentsSubscriptionLike,
  { isTest, now }: Context,
): ShopPurchase => ({
  products: [subscription.product_id],
  isOnce: false,
  tell: () => {
    const state = getState(subscription, now);

    if (state === null) {
      return null;
    }

    return createHeldFacts({
      state,
      since: toDate(subscription.created_at),
      end: getEnd(subscription),
      isLeaving: subscription.cancel_at_next_billing_date,
      isTest,
      now,
    });
  },
});

const createOncePurchase = (
  { created_at, refund_status, dispute_status }: DodoPaymentsPaymentLike,
  { product, isTest, now }: Context & { product: string },
): ShopPurchase => ({
  products: [product],
  isOnce: true,
  tell: () => {
    const isTakenBack =
      refund_status === "full" || LOST_DISPUTES.includes(dispute_status);

    return createHeldFacts({
      state: isTakenBack ? "refunded" : "paid",
      since: toDate(created_at),
      end: null,
      isTest,
      now,
    });
  },
});

const listSubscriptions = async (
  sdk: DodoPaymentsLike,
  customer: string,
  context: Context,
) => {
  const purchases: ShopPurchase[] = [];

  const subscriptions = sdk.subscriptions.list({
    customer_id: customer,
    ...PAGES,
  });

  for await (const subscription of subscriptions) {
    purchases.push(createSubscriptionPurchase(subscription, context));
  }

  return purchases;
};

const isPaidOnce = async (
  sdk: DodoPaymentsLike,
  { payment_id, subscription_ids }: DodoPaymentsPaymentLike,
  product: string,
) => {
  if (subscription_ids.length === 0) {
    return true;
  }

  const { product_cart } = await sdk.payments.retrieve(payment_id);

  return (product_cart ?? []).some(({ product_id }) => product_id === product);
};

const listPaidOnce = async (
  sdk: DodoPaymentsLike,
  customer: string,
  context: Context & { product: string },
) => {
  const purchases: ShopPurchase[] = [];

  const payments = sdk.payments.list({
    customer_id: customer,
    product_id: context.product,
    status: "succeeded",
    ...PAGES,
  });

  for await (const payment of payments) {
    if (await isPaidOnce(sdk, payment, context.product)) {
      purchases.push(createOncePurchase(payment, context));
    }
  }

  return purchases;
};

const getProduct = async (sdk: DodoPaymentsLike, id: string) => {
  const product = await askUnlessMissing(() => sdk.products.retrieve(id));

  if (product === null) {
    return null;
  }

  return {
    name: product.name ?? id,
    isActive: true,
    isRecurring: product.is_recurring,
    isOnce: !product.is_recurring,
  };
};

/**
 * Dodo Payments as a shop of `PerkServer`. Somebody has a plan while a
 * subscription to one of its products is `active` or `past_due`, and for ever
 * when they paid once for one that stands in `once`, until all of it is
 * refunded or a dispute is lost.
 *
 * @example
 * ```ts
 * dodopayments({
 *   sdk: new DodoPayments({ bearerToken: process.env.DODO_PAYMENTS_API_KEY }),
 *   webhook: { secrets: [process.env.DODO_PAYMENTS_WEBHOOK_KEY] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["pdt_month"], once: ["pdt_life"] } },
 * });
 * ```
 */
export const dodopayments = <
  const TSold extends { readonly [plan: string]: ShopPlan | null },
>({
  sdk,
  webhook: { secrets },
  customers,
  plans,
  isTest = false,
}: DodoPaymentsOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listSold<keyof TSold & string, ShopPlan>(plans);

  return {
    name: "dodopayments",
    plans,
    sender: createSender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          prefix: PREFIX,
          on: ["subscription.*", "payment.*", "refund.*"],
          places: [["customer", "customer_id"]],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: async (customer, now) => {
        const context = { isTest, now };

        const purchases = await Promise.all([
          listSubscriptions(sdk, customer, context),
          ...listOnce(sold).map((product) =>
            listPaidOnce(sdk, customer, { ...context, product }),
          ),
        ]);

        return purchases.flat();
      },
      openPortal: async (customer) => {
        const { link } = await sdk.customers.customerPortal.create(customer);

        return link;
      },
    }),
    check: () =>
      checkProducts({
        shop: NAME,
        sold,
        getProduct: (id) => getProduct(sdk, id),
      }),
    tell: (owner) => ({
      type: "subscription.updated",
      data: { owner },
    }),
  };
};
