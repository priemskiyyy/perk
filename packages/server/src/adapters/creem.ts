import type { CreemLike } from "src/types/CreemLike";
import type { CreemOptions } from "src/types/CreemOptions";
import type { CreemSubscriptionLike } from "src/types/CreemSubscriptionLike";
import type { CreemTransactionLike } from "src/types/CreemTransactionLike";
import type { CreemPage } from "src/types/internal/CreemPage";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";
import type { ShopPlan } from "src/types/ShopPlan";
import { toDate } from "src/utils/common/toDate";
import { CREEM_PAYMENTS, CREEM_STATES } from "src/utils/constants/states";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";
import { checkProducts } from "src/utils/internal/checkProducts";
import { createCreemSender } from "src/utils/internal/createCreemSender";
import { createCustomerReader } from "src/utils/internal/createCustomerReader";
import { createHeldFacts } from "src/utils/internal/createHeldFacts";
import { createCustomerFollow } from "src/utils/internal/createCustomerFollow";
import { createMarkedOwnerSearch } from "src/utils/internal/createMarkedOwnerSearch";
import { listOnce } from "src/utils/internal/listOnce";
import { listSold } from "src/utils/internal/listSold";
import { readStatus } from "src/utils/internal/readStatus";

const NAME = "Creem";
const PREFIX = "creem/";
const PAGE_SIZE = 100;

const IS_PAID_ONCE = { payment: true, invoice: false };

const isTestMode = (mode: string) => mode !== "prod";

const listProducts = ({ product, items = [] }: CreemSubscriptionLike) => [
  typeof product === "string" ? product : product.id,
  ...items.flatMap(({ productId }) => productId ?? []),
];

const createSubscriptionPurchase = (
  subscription: CreemSubscriptionLike,
  now: Date,
): ShopPurchase => ({
  products: listProducts(subscription),
  isOnce: false,
  tell: () => {
    const { status, mode, createdAt, canceledAt, currentPeriodEndDate } =
      subscription;

    const state = readStatus(NAME, CREEM_STATES, status);
    const end = toDate(currentPeriodEndDate);

    return createHeldFacts({
      state,
      since: toDate(createdAt),
      end: state === "ended" ? (toDate(canceledAt) ?? end) : end,
      isLeaving: status === "scheduled_cancel",
      isTest: isTestMode(mode),
      now,
    });
  },
});

const createOncePurchase = (
  { status, mode, createdAt }: CreemTransactionLike,
  { product, now }: { product: string; now: Date },
): ShopPurchase => ({
  products: [product],
  isOnce: true,
  tell: () => {
    const state = readStatus(NAME, CREEM_PAYMENTS, status);

    if (state === null) {
      return null;
    }

    return createHeldFacts({
      state,
      since: new Date(createdAt),
      end: null,
      isTest: isTestMode(mode),
      now,
    });
  },
});

const listPages = async <TItem>(
  ask: (page: number) => Promise<CreemPage<TItem>>,
) => {
  const found: TItem[] = [];
  let page: number | null = 1;

  while (page !== null) {
    const { items, pagination } = await ask(page);

    found.push(...items);
    page = pagination.nextPage;
  }

  return found;
};

const listSubscriptions = async (
  sdk: CreemLike,
  customer: string,
  now: Date,
) => {
  const subscriptions = await listPages((page) =>
    sdk.customers.listSubscriptions({
      id: customer,
      pageNumber: page,
      pageSize: PAGE_SIZE,
    }),
  );

  return subscriptions.map((one) => createSubscriptionPurchase(one, now));
};

const listPaidOnce = async (
  sdk: CreemLike,
  customer: string,
  { product, now }: { product: string; now: Date },
) => {
  const transactions = await listPages(async (page) => {
    const { result } = await sdk.transactions.search({
      customerId: customer,
      productId: product,
      pageNumber: page,
      pageSize: PAGE_SIZE,
    });

    return result;
  });

  return transactions
    .filter(({ type }) => readStatus(NAME, IS_PAID_ONCE, type))
    .map((one) => createOncePurchase(one, { product, now }));
};

const getProduct = async (sdk: CreemLike, id: string) => {
  const product = await askUnlessMissing(() => sdk.products.get({ id }));

  if (product === null) {
    return null;
  }

  const { name, status, billingType } = product.result;

  return {
    name,
    isActive: status === "active",
    isRecurring: billingType === "recurring",
    isOnce: billingType === "onetime",
  };
};

/**
 * Creem as a shop of `PerkServer`. Somebody has a plan while a subscription to
 * one of its products is `active`, `trialing`, `scheduled_cancel` or
 * `past_due`, and for ever when they paid once for one that stands in `once`,
 * until it is refunded or charged back.
 *
 * @example
 * ```ts
 * creem({
 *   sdk: new Creem({ apiKey: process.env.CREEM_API_KEY }),
 *   webhook: { secrets: [process.env.CREEM_WEBHOOK_SECRET] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["prod_month"], once: ["prod_life"] } },
 * });
 * ```
 */
export const creem = <
  const TSold extends { readonly [plan: string]: ShopPlan | null },
>({
  sdk,
  webhook: { secrets },
  customers,
  plans,
}: CreemOptions<TSold>): ServerEntitlementAdapter<
  keyof TSold & string,
  TSold
> => {
  const sold = listSold<keyof TSold & string, ShopPlan>(plans);

  return {
    name: "creem",
    plans,
    sender: createCreemSender({
      secrets,
      follow: {
        owner: createCustomerFollow({
          prefix: PREFIX,
          on: ["subscription.*", "checkout.*", "refund.*", "dispute.*"],
          places: [
            ["customer"],
            ["customer", "id"],
            ["transaction", "customer"],
          ],
        }),
      },
    }),
    toOwner: createMarkedOwnerSearch(customers, PREFIX),
    ...createCustomerReader<keyof TSold & string>({
      customers,
      sold,
      listPurchases: async (customer, now) => {
        const purchases = await Promise.all([
          listSubscriptions(sdk, customer, now),
          ...listOnce(sold).map((product) =>
            listPaidOnce(sdk, customer, { product, now }),
          ),
        ]);

        return purchases.flat();
      },
      openPortal: async (customer) => {
        const { customerPortalLink } = await sdk.customers.generateBillingLinks(
          {
            customerId: customer,
          },
        );

        return customerPortalLink;
      },
    }),
    check: () =>
      checkProducts({
        shop: NAME,
        sold,
        getProduct: (id) => getProduct(sdk, id),
      }),
    tell: (owner) => ({
      type: "subscription.update",
      data: { owner },
    }),
  };
};
