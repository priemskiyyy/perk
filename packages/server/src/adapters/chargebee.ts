import type { ShopProduct } from "src/types/internal/ShopProduct";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { ChargebeeLike } from "src/types/ChargebeeLike";
import type { ChargebeeOptions } from "src/types/ChargebeeOptions";
import type { ChargebeePlan } from "src/types/ChargebeePlan";
import type { ChargebeeSubscriptionLike } from "src/types/ChargebeeSubscriptionLike";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { ShopPlan } from "src/types/ShopPlan";
import { toDate } from "src/utils/common/toDate";
import { CHARGEBEE_STATES } from "src/utils/constants/states";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";
import { checkProducts } from "src/utils/internal/checkProducts";
import { createChargebeeSender } from "src/utils/internal/createChargebeeSender";
import { DAY } from "src/utils/constants/time";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Chargebee";
const PAGE_SIZE = 100;
const PREFIX = "chargebee/";

const DECLINED: readonly (string | undefined)[] = ["not_paid", "no_card"];

const SAME_IDS: ShopCustomers = {
  idOf: async (owner) => owner,
  ownerOf: async (id) => id,
};

type Listed = Awaited<
  ReturnType<ChargebeeLike["subscription"]["list"]>
>["list"][number];

const isLate = ({ subscription, customer }: Listed, now: Date) => {
  const { due_invoices_count = 0, due_since } = subscription;
  const days = subscription.net_term_days ?? customer.net_term_days ?? 0;
  const collection = subscription.auto_collection ?? customer.auto_collection;
  const since = toDate(due_since);

  if (due_invoices_count === 0 || collection !== "on") {
    return false;
  }

  return since === null || since.getTime() + days * DAY <= now.getTime();
};

const getState = (listed: Listed, now: Date) => {
  const { status, cancel_reason } = listed.subscription;
  const state = readStatus(NAME, CHARGEBEE_STATES, status);

  if (state === "ended" && DECLINED.includes(cancel_reason)) {
    return "locked";
  }

  return state === "paid" && isLate(listed, now) ? "late" : state;
};

const getLeavingDate = (
  { cancelled_at, pause_date }: ChargebeeSubscriptionLike,
  now: Date,
) => {
  const [first = null] = [toDate(cancelled_at), toDate(pause_date)]
    .filter((at) => at !== null)
    .filter((at) => at > now)
    .sort((one, other) => one.getTime() - other.getTime());

  return first;
};

const getEnd = ({
  status,
  trial_end,
  current_term_end,
  cancelled_at,
  pause_date,
}: ChargebeeSubscriptionLike) => {
  if (status === "paused") {
    return toDate(pause_date);
  }

  if (status === "cancelled" || status === "transferred") {
    return toDate(cancelled_at);
  }

  return toDate(status === "in_trial" ? trial_end : current_term_end);
};

const createPurchase = (
  listed: Listed,
  { isTest, now }: { isTest: boolean; now: Date },
): ShopPurchase => {
  const { subscription } = listed;
  const { plan_id, subscription_items = [] } = subscription;

  return {
    products: [
      ...(plan_id === undefined ? [] : [plan_id]),
      ...subscription_items.map(({ item_price_id }) => item_price_id),
    ],
    isOnce: false,
    tell: () => {
      const state = getState(listed, now);

      if (state === null) {
        return null;
      }

      const leavesAt = getLeavingDate(subscription, now);

      return createHeldFacts({
        state,
        since: toDate(subscription.started_at ?? subscription.created_at),
        end: leavesAt ?? getEnd(subscription),
        isLeaving: leavesAt !== null || subscription.status === "non_renewing",
        returns: toDate(subscription.resume_date),
        isTest,
        now,
      });
    },
  };
};

const listPurchases = async (
  sdk: ChargebeeLike,
  customer: string,
  context: { isTest: boolean; now: Date },
) => {
  const purchases: ShopPurchase[] = [];
  let page: { offset?: string } | null = {};

  while (page !== null) {
    const { list, next_offset } = await sdk.subscription.list({
      customer_id: { is: customer },
      limit: PAGE_SIZE,
      ...page,
    });

    purchases.push(...list.map((one) => createPurchase(one, context)));
    page = next_offset === undefined ? null : { offset: next_offset };
  }

  return purchases;
};

const getPrice = async (
  sdk: ChargebeeLike,
  id: string,
): Promise<ShopProduct | null> => {
  const price = await askUnlessMissing(() => sdk.itemPrice.retrieve(id));

  if (price === null) {
    return null;
  }

  return {
    name: price.item_price.name,
    isActive: price.item_price.status !== "archived",
    isRecurring: null,
    isOnce: null,
  };
};

const listPrices = <TPlan extends string>(plans: {
  readonly [TName in TPlan]: ChargebeePlan | null;
}): SoldPlan<TPlan, ShopPlan>[] =>
  listSold<TPlan, ChargebeePlan>(plans).map(({ plan, sold: { prices } }) => ({
    plan,
    sold: { products: prices },
  }));

/**
 * Chargebee as a shop of `PerkServer`. Somebody has a plan while a
 * subscription with one of its prices is `active`, `in_trial` or
 * `non_renewing`. An invoice that waits for a card is a trouble with the
 * payment, and one that they pay by hand is none.
 *
 * What is only paid once has no subscription there, so it brings no plan.
 *
 * @example
 * ```ts
 * chargebee({
 *   sdk: new Chargebee({ site: "acme", apiKey: process.env.CHARGEBEE_API_KEY }),
 *   webhook: { secrets: [process.env.CHARGEBEE_WEBHOOK_LOGIN] },
 *   plans: { premium: { prices: ["pro-USD-Monthly", "pro-USD-Yearly"] } },
 * });
 * ```
 */
export const chargebee = <
  const TSold extends { readonly [plan: string]: ChargebeePlan | null },
>({
  sdk,
  webhook: { secrets },
  customers = SAME_IDS,
  plans,
  isTest = false,
}: ChargebeeOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listPrices<keyof TSold & string>(plans);

  return {
    name: "chargebee",
    plans,
    sender: createChargebeeSender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          on: ["*"],
          prefix: PREFIX,
          places: [
            ["customer", "id"],
            ["subscription", "customer_id"],
          ],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: (customer, now) =>
        listPurchases(sdk, customer, { isTest, now }),
      openPortal: async (id) => {
        const session = await askUnlessMissing(() =>
          sdk.portalSession.create({ customer: { id } }),
        );

        return session?.portal_session.access_url ?? null;
      },
    }),
    check: () =>
      checkProducts({
        shop: NAME,
        sold,
        getProduct: (id) => getPrice(sdk, id),
      }),
    tell: (owner) => ({
      type: "subscription_changed",
      data: { owner },
    }),
  };
};
