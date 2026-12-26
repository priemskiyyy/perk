import { pick, toItems, toText } from "@priemskiyyy/dock";

import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { LemonSqueezyOptions } from "src/types/LemonSqueezyOptions";
import type { LemonSqueezyPlan } from "src/types/LemonSqueezyPlan";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopPlan } from "src/types/ShopPlan";
import { toDate } from "src/utils/common/toDate";
import {
  LEMON_SQUEEZY_ORDERS,
  LEMON_SQUEEZY_STATES,
} from "src/utils/constants/states";
import { checkProducts } from "src/utils/internal/checkProducts";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createLemonSqueezySender } from "src/utils/internal/createLemonSqueezySender";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { createShopError } from "src/utils/internal/createShopError";
import { createShopRequest } from "src/utils/internal/createShopRequest";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Lemon Squeezy";
const PREFIX = "lemonsqueezy/";
const API_URL = "https://api.lemonsqueezy.com/v1";
const NOT_FOUND = 404;

type Bought = "orders" | "subscriptions";

type Ask = (path: string) => ReturnType<ReturnType<typeof createShopRequest>>;

const getPath = (customer: string) =>
  `/customers/${encodeURIComponent(customer)}`;

const getWord = (fields: unknown, name: string) =>
  toText(pick(fields, name)) ?? "";

const getVariantId = (fields: unknown) => {
  const variant = getWord(fields, "variant_id");

  if (variant === "") {
    throw new Error(`${NAME} did not say what this customer bought.`);
  }

  return variant;
};

const listRelated = async (request: Ask, first: string, name: Bought) => {
  const found: unknown[] = [];
  let path: string | null = first;

  while (path !== null) {
    const { status, body } = await request(path);
    const list = pick(body, "data");
    const next = toText(pick(body, "links", "next"));

    const isElsewhere = next !== null && !next.startsWith(`${API_URL}/`);

    if (status >= 300 || !Array.isArray(list) || isElsewhere) {
      throw new Error(`${NAME} did not say which ${name} this customer has.`);
    }

    found.push(...list);
    path = next === null ? null : next.slice(API_URL.length);
  }

  return found;
};

const listIncluded = (body: unknown, linked: unknown[], name: Bought) => {
  const found = toItems(pick(body, "included")).filter(
    (one) => pick(one, "type") === name,
  );

  const ids = found.map((one) => pick(one, "id"));

  if (linked.some((one) => !ids.includes(pick(one, "id")))) {
    throw new Error(`${NAME} left out some of the ${name} of this customer.`);
  }

  return found;
};

const listBought = async (
  request: Ask,
  { customer, body, name }: { customer: string; body: unknown; name: Bought },
) => {
  const linked = pick(body, "data", "relationships", name, "data");

  const bought = Array.isArray(linked)
    ? listIncluded(body, linked, name)
    : await listRelated(request, `${getPath(customer)}/${name}`, name);

  return bought.map((one) => pick(one, "attributes"));
};

const getSubscriptionState = (fields: unknown, now: Date) => {
  const status = getWord(fields, "status");
  const state = readStatus(NAME, LEMON_SQUEEZY_STATES, status);

  if (state === "paused" && pick(fields, "pause", "mode") === "free") {
    return "paid";
  }

  const trialEnd = toDate(pick(fields, "trial_ends_at"));
  const isTrial = trialEnd !== null && trialEnd > now;

  return status === "cancelled" && isTrial ? "trial" : state;
};

const SUBSCRIPTION_ENDS: Readonly<Record<string, string>> = {
  on_trial: "trial_ends_at",
  active: "renews_at",
  cancelled: "ends_at",
  expired: "ends_at",
};

const createSubscriptionPurchase = (
  fields: unknown,
  now: Date,
): ShopPurchase => ({
  products: [getVariantId(fields)],
  isOnce: false,
  tell: () => {
    const state = getSubscriptionState(fields, now);
    const status = getWord(fields, "status");
    const end = SUBSCRIPTION_ENDS[status];

    return createHeldFacts({
      state,
      since: toDate(pick(fields, "created_at")),
      end: end === undefined ? null : toDate(pick(fields, end)),
      isLeaving: status === "cancelled",
      returns: toDate(pick(fields, "pause", "resumes_at")),
      isTest: pick(fields, "test_mode") === true,
      now,
    });
  },
});

const createOrderPurchase = (fields: unknown, now: Date): ShopPurchase => ({
  products: [getVariantId(pick(fields, "first_order_item"))],
  isOnce: true,
  tell: () => {
    const status = getWord(fields, "status");
    const state = readStatus(NAME, LEMON_SQUEEZY_ORDERS, status);

    if (state === null) {
      return null;
    }

    return createHeldFacts({
      state,
      since: toDate(pick(fields, "created_at")),
      end: state === "refunded" ? toDate(pick(fields, "refunded_at")) : null,
      isTest: pick(fields, "test_mode") === true,
      now,
    });
  },
});

const getCustomer = async (request: Ask, customer: string, query = "") => {
  const { status, body } = await request(`${getPath(customer)}${query}`);

  if (status === NOT_FOUND) {
    return null;
  }

  if (status >= 300 || pick(body, "data", "attributes") === undefined) {
    throw createShopError(NAME, status);
  }

  return body;
};

const getVariant = async (request: Ask, id: string) => {
  const { status, body } = await request(
    `/variants/${encodeURIComponent(id)}?include=price-model`,
  );

  if (status === NOT_FOUND) {
    return null;
  }

  const variant = pick(body, "data", "attributes");

  if (status >= 300 || variant === undefined) {
    throw new Error(
      `${NAME} answered with status ${status}, and not with a variant.`,
    );
  }

  const [price] = toItems(pick(body, "included"));
  const category = toText(pick(price, "attributes", "category"));

  return {
    name: getWord(variant, "name"),
    isActive: pick(variant, "status") !== "draft",
    isRecurring: category === null ? null : category === "subscription",
    isOnce: category === null ? null : category !== "subscription",
  };
};

const listVariants = <TPlan extends string>(plans: {
  readonly [TName in TPlan]: LemonSqueezyPlan | null;
}): SoldPlan<TPlan, ShopPlan>[] =>
  listSold<TPlan, LemonSqueezyPlan>(plans).map(
    ({ plan, sold: { variants = [], once = [] } }) => ({
      plan,
      sold: { products: variants, once },
    }),
  );

/**
 * Lemon Squeezy as a shop of `PerkServer`. Somebody has a plan while a
 * subscription to one of its variants is running there, also `past_due`, and
 * for ever when they paid once for one that stands in `once`, until all of it
 * is refunded.
 *
 * Of an order it reads the first item, the only one that stands in it.
 *
 * @example
 * ```ts
 * lemonsqueezy({
 *   apiKey: process.env.LEMON_SQUEEZY_API_KEY,
 *   webhook: { secrets: [process.env.LEMON_SQUEEZY_WEBHOOK_SECRET] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { variants: ["101"], once: ["103"] } },
 * });
 * ```
 */
export const lemonsqueezy = <
  const TSold extends { readonly [plan: string]: LemonSqueezyPlan | null },
>({
  apiKey,
  webhook: { secrets },
  customers,
  plans,
  fetch = globalThis.fetch,
}: LemonSqueezyOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listVariants<keyof TSold & string>(plans);
  const ask = createShopRequest({ name: NAME, apiKey, fetch });

  const request: Ask = async (path) =>
    ask(`${API_URL}${path}`, {
      accept: "application/vnd.api+json",
      authorization: `Bearer ${apiKey}`,
    });

  return {
    name: "lemonsqueezy",
    plans,
    sender: createLemonSqueezySender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          on: ["*"],
          prefix: PREFIX,
          places: [["attributes", "customer_id"]],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: async (customer, now) => {
        const body = await getCustomer(
          request,
          customer,
          "?include=subscriptions,orders",
        );

        if (body === null) {
          return [];
        }

        const [subscriptions, orders] = await Promise.all([
          listBought(request, { customer, body, name: "subscriptions" }),
          listBought(request, { customer, body, name: "orders" }),
        ]);

        return [
          ...subscriptions.map((one) => createSubscriptionPurchase(one, now)),
          ...orders.map((one) => createOrderPurchase(one, now)),
        ];
      },
      openPortal: async (customer) => {
        const body = await getCustomer(request, customer);

        return toText(
          pick(body, "data", "attributes", "urls", "customer_portal"),
        );
      },
    }),
    check: () =>
      checkProducts({
        shop: NAME,
        sold,
        getProduct: (id) => getVariant(request, id),
      }),
    tell: (owner) => ({
      type: "subscription_updated",
      data: { owner },
    }),
  };
};
