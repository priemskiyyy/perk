import { adapty, stripe } from "@priemskiyyy/perk-server";
import type { ShopCustomers, StripeLike } from "@priemskiyyy/perk-server";

type Options = {
  sdk: StripeLike;
  customers: ShopCustomers;
  apiKey: string;
  webhook: { secrets: string[] };
};

export const createOtherShops = ({
  sdk,
  customers,
  apiKey,
  webhook,
}: Options) => ({
  web: stripe({
    sdk,
    webhook,
    customers,
    plans: {
      pro: { products: ["prod_pro"] },
      studio: { products: ["prod_studio"] },
    },
  }),
  phone: adapty({
    apiKey,
    webhook,
    plans: { pro: "premium", studio: null },
  }),
});
