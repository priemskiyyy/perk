import {
  chargebee,
  creem,
  dodopayments,
  lemonsqueezy,
  paddle,
} from "@priemskiyyy/perk-server";
import type {
  ChargebeeLike,
  CreemLike,
  DodoPaymentsLike,
  PaddleLike,
  ShopCustomers,
} from "@priemskiyyy/perk-server";

type Options = {
  sdks: {
    paddle: PaddleLike;
    dodopayments: DodoPaymentsLike;
    creem: CreemLike;
    chargebee: ChargebeeLike;
  };
  customers: ShopCustomers;
  apiKey: string;
  webhook: { secrets: string[] };
};

export const createWebShops = ({
  sdks,
  customers,
  apiKey,
  webhook,
}: Options) => ({
  paddle: paddle({
    sdk: sdks.paddle,
    webhook,
    customers,
    plans: {
      pro: { products: ["pro_month"], once: ["pro_life"] },
      studio: { products: ["pro_studio"] },
    },
  }),
  lemonsqueezy: lemonsqueezy({
    apiKey,
    webhook,
    customers,
    plans: {
      pro: { variants: ["101"], once: ["102"] },
      studio: null,
    },
  }),
  dodopayments: dodopayments({
    sdk: sdks.dodopayments,
    webhook,
    customers,
    plans: { pro: { products: ["pdt_pro"] }, studio: null },
  }),
  creem: creem({
    sdk: sdks.creem,
    webhook,
    customers,
    plans: { pro: { products: ["prod_pro"] }, studio: null },
  }),
  chargebee: chargebee({
    sdk: sdks.chargebee,
    webhook: { secrets: ["perk:a long password"] },
    plans: {
      pro: { prices: ["pro-EUR-Monthly", "pro-EUR-Yearly"] },
      studio: { prices: ["studio-EUR-Monthly"] },
    },
  }),
});
