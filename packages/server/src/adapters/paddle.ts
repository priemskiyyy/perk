import { paddle as createSender } from "@priemskiyyy/dock/paddle";

import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { PaddleLike } from "src/types/PaddleLike";
import type { PaddleOptions } from "src/types/PaddleOptions";
import type { PaddleSubscriptionLike } from "src/types/PaddleSubscriptionLike";
import type { PaddleTransactionLike } from "src/types/PaddleTransactionLike";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopPlan } from "src/types/ShopPlan";
import { toDate } from "src/utils/common/toDate";
import { PADDLE_STATES } from "src/utils/constants/states";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";
import { checkProducts } from "src/utils/internal/checkProducts";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { listOnce } from "src/utils/internal/listOnce";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Paddle";
const PREFIX = "paddle/";
const SUBSCRIPTIONS_AT_ONCE = 200;
const TRANSACTIONS_AT_ONCE = 30;

type Adjustment = NonNullable<PaddleTransactionLike["adjustments"]>[number];

type Context = { isTest: boolean; now: Date };

const getEnd = ({
  status,
  canceledAt,
  pausedAt,
  scheduledChange,
  currentBillingPeriod,
  nextBilledAt,
}: PaddleSubscriptionLike) => {
  if (status === "canceled") {
    return toDate(canceledAt);
  }

  if (status === "paused") {
    return toDate(pausedAt);
  }

  return (
    toDate(scheduledChange?.effectiveAt) ??
    toDate(currentBillingPeriod?.endsAt) ??
    toDate(nextBilledAt)
  );
};

const createSubscriptionPurchase = (
  subscription: PaddleSubscriptionLike,
  { isTest, now }: Context,
): ShopPurchase => ({
  products: subscription.items.map(({ price }) => price.productId),
  isOnce: false,
  tell: () => {
    const { status, startedAt, createdAt, scheduledChange } = subscription;
    const state = readStatus(NAME, PADDLE_STATES, status);
    const change = scheduledChange?.action;

    return createHeldFacts({
      state,
      since: toDate(startedAt ?? createdAt),
      end: getEnd(subscription),
      isLeaving: change === "cancel" || change === "pause",
      returns:
        change === "resume" ? toDate(scheduledChange?.effectiveAt) : null,
      isTest,
      now,
    });
  },
});

const DISPUTES: ReadonlyMap<string, number> = new Map([
  ["chargeback", 1],
  ["chargeback_reverse", -1],
]);

type TakenBack = { refunded: number; disputed: number; at: string | null };

const getTakenBackAt = (
  { adjustments, details }: PaddleTransactionLike,
  price: string,
) => {
  const line = details?.lineItems.find(({ priceId }) => priceId === price);
  const paid = Number(line?.totals?.total ?? 0);
  const whole = paid > 0 ? paid : 1;

  const getAmount = ({ type, items }: Adjustment) => {
    const item = items.find(({ itemId }) => itemId === line?.id);

    if (type === "full" || item?.type === "full") {
      return whole;
    }

    return paid > 0 ? Number(item?.totals?.total ?? item?.amount ?? 0) : 0;
  };

  return (adjustments ?? [])
    .filter(({ status }) => status === "approved")
    .sort(
      (one, other) => Date.parse(one.createdAt) - Date.parse(other.createdAt),
    )
    .reduce<TakenBack>(
      (before, adjustment) => {
        const { action, createdAt } = adjustment;
        const amount = getAmount(adjustment);
        const change = (DISPUTES.get(action) ?? 0) * amount;
        const refunded = before.refunded + (action === "refund" ? amount : 0);
        const disputed = Math.max(0, before.disputed + change);
        const isWhole = refunded + disputed >= whole;

        return {
          refunded,
          disputed,
          at: isWhole ? (before.at ?? createdAt) : null,
        };
      },
      { refunded: 0, disputed: 0, at: null },
    ).at;
};

const listOncePurchases = (
  transaction: PaddleTransactionLike,
  { isTest, now }: Context,
): ShopPurchase[] =>
  transaction.items
    .flatMap(({ price }) => (price?.billingCycle === null ? [price] : []))
    .map(({ id, productId }) => ({
      products: [productId],
      isOnce: true,
      tell: () => {
        const takenBackAt = getTakenBackAt(transaction, id);

        return createHeldFacts({
          state: takenBackAt === null ? "paid" : "refunded",
          since: toDate(transaction.createdAt),
          end: toDate(takenBackAt),
          isTest,
          now,
        });
      },
    }));

const listSubscriptions = async (
  sdk: PaddleLike,
  customer: string,
  context: Context,
) => {
  const purchases: ShopPurchase[] = [];

  const subscriptions = sdk.subscriptions.list({
    customerId: [customer],
    status: ["active", "canceled", "past_due", "paused", "trialing"],
    perPage: SUBSCRIPTIONS_AT_ONCE,
  });

  for await (const subscription of subscriptions) {
    purchases.push(createSubscriptionPurchase(subscription, context));
  }

  return purchases;
};

const listPaidOnce = async (
  sdk: PaddleLike,
  customer: string,
  context: Context,
) => {
  const purchases: ShopPurchase[] = [];

  const transactions = sdk.transactions.list({
    customerId: [customer],
    status: ["completed", "paid"],
    include: ["adjustment"],
    perPage: TRANSACTIONS_AT_ONCE,
  });

  for await (const transaction of transactions) {
    purchases.push(...listOncePurchases(transaction, context));
  }

  return purchases;
};

const getProduct = async (sdk: PaddleLike, id: string) => {
  const product = await askUnlessMissing(() =>
    sdk.products.get(id, { include: ["prices"] }),
  );

  if (product === null) {
    return null;
  }

  const prices = product.prices?.filter(({ status }) => status === "active");

  return {
    name: product.name,
    isActive: product.status === "active",
    isRecurring:
      prices?.some(({ billingCycle }) => billingCycle !== null) ?? null,
    isOnce: prices?.some(({ billingCycle }) => billingCycle === null) ?? null,
  };
};

/**
 * Paddle Billing as a shop of `PerkServer`. Somebody has a plan while a
 * subscription to one of its products is `active`, `trialing` or `past_due`,
 * and for ever when they paid once for one that stands in `once`, until all of
 * it is refunded or charged back.
 *
 * @example
 * ```ts
 * paddle({
 *   sdk: new Paddle(process.env.PADDLE_API_KEY),
 *   webhook: { secrets: [process.env.PADDLE_WEBHOOK_SECRET] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["pro_month"], once: ["pro_life"] } },
 * });
 * ```
 */
export const paddle = <
  const TSold extends { readonly [plan: string]: ShopPlan | null },
>({
  sdk,
  webhook: { secrets },
  customers,
  plans,
  isTest = false,
}: PaddleOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listSold<keyof TSold & string, ShopPlan>(plans);

  return {
    name: "paddle",
    plans,
    sender: createSender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          prefix: PREFIX,
          on: ["subscription.*", "transaction.*", "adjustment.*"],
          places: [["customer_id"]],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: async (customer, now) => {
        const context = { isTest, now };

        const [subscriptions, once] = await Promise.all([
          listSubscriptions(sdk, customer, context),
          listOnce(sold).length === 0
            ? []
            : listPaidOnce(sdk, customer, context),
        ]);

        return [...subscriptions, ...once];
      },
      openPortal: async (customer) => {
        const { urls } = await sdk.customerPortalSessions.create(customer);

        return urls.general.overview;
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
