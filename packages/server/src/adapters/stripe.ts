import { stripe as createSender } from "@priemskiyyy/dock/stripe";

import { checkStripe } from "src/adapters/checkStripe";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { SubscriptionState } from "src/types/internal/SubscriptionState";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { StripeLike } from "src/types/StripeLike";
import type { StripeOptions } from "src/types/StripeOptions";
import type { StripePlan } from "src/types/StripePlan";
import type { StripeSubscriptionLike } from "src/types/StripeSubscriptionLike";
import { toDate } from "src/utils/common/toDate";
import { STRIPE_STATES } from "src/utils/constants/states";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Stripe";
const PAGE_SIZE = 100;
const PREFIX = "stripe/";

const REASONS: ReadonlyMap<string | undefined, SubscriptionState> = new Map([
  ["payment_failed", "locked"],
  ["payment_disputed", "refunded"],
]);

const PAUSED_FOR_PAYMENT: readonly (string | undefined)[] = [
  "first_payment_failure",
  "final_payment_failure",
];

const getState = ({
  status,
  cancellation_details,
  status_details,
}: StripeSubscriptionLike) => {
  const state = readStatus(NAME, STRIPE_STATES, status);

  if (state === "ended") {
    return REASONS.get(cancellation_details?.reason ?? undefined) ?? state;
  }

  const isDeclined = PAUSED_FOR_PAYMENT.includes(
    status_details?.paused?.subscription.type,
  );

  return state === "paused" && isDeclined ? "locked" : state;
};

const getEnd = (
  { status, cancel_at, ended_at, status_details }: StripeSubscriptionLike,
  period: Date | null,
) => {
  if (status === "canceled") {
    return toDate(ended_at) ?? period;
  }

  if (status === "paused") {
    return toDate(status_details?.paused?.transitioned_at) ?? period;
  }

  return toDate(cancel_at) ?? period;
};

const createPurchases = (
  subscription: StripeSubscriptionLike,
  now: Date,
): ShopPurchase[] =>
  subscription.items.data.map(({ price: { product }, current_period_end }) => ({
    products: [typeof product === "string" ? product : product.id],
    isOnce: false,
    tell: () => {
      const { cancel_at, cancel_at_period_end, livemode, start_date } =
        subscription;

      const state = getState(subscription);

      if (state === null) {
        return null;
      }

      return createHeldFacts({
        state,
        since: toDate(start_date),
        end: getEnd(subscription, toDate(current_period_end)),
        isLeaving: cancel_at_period_end || cancel_at !== null,
        isTest: !livemode,
        now,
      });
    },
  }));

const listPurchases = async (sdk: StripeLike, customer: string, now: Date) => {
  const purchases: ShopPurchase[] = [];

  const pages = sdk.subscriptions.list({
    customer,
    status: "all",
    limit: PAGE_SIZE,
  });

  for await (const subscription of pages) {
    purchases.push(...createPurchases(subscription, now));
  }

  return purchases;
};

/**
 * Stripe as a shop of `PerkServer`. Somebody has a plan while a subscription
 * to one of its products is `active`, `trialing` or `past_due`: your settings
 * at Stripe say how long a declined card is tried again.
 *
 * Subscriptions only. Stripe has no lasting word for "paid once", so give
 * that with `perk.for(owner).gift.give(plan, { until: null })`.
 *
 * @example
 * ```ts
 * stripe({
 *   sdk: new Stripe(process.env.STRIPE_KEY),
 *   webhook: { secrets: [process.env.STRIPE_WEBHOOK_SECRET] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["prod_1"] } },
 * });
 * ```
 */
export const stripe = <
  const TSold extends { readonly [plan: string]: StripePlan | null },
>({
  sdk,
  webhook: { secrets },
  customers,
  plans,
}: StripeOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listSold<keyof TSold & string, StripePlan>(plans);

  return {
    name: "stripe",
    plans,
    sender: createSender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          prefix: PREFIX,
          on: [
            "customer.subscription.*",
            "invoice.paid",
            "invoice.payment_failed",
            "entitlements.active_entitlement_summary.updated",
          ],
          places: [["customer"]],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: (customer, now) => listPurchases(sdk, customer, now),
      openPortal: async (customer) => {
        const { url } = await sdk.billingPortal.sessions.create({ customer });

        return url;
      },
    }),
    check: () => checkStripe(sdk, sold),
    tell: (owner) => ({
      type: "customer.subscription.updated",
      data: { owner },
    }),
  };
};
