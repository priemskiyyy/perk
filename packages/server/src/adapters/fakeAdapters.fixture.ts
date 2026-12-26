import { adapty } from "src/adapters/adapty";
import { createFakeAdapty } from "src/adapters/fakeAdapty.fixture";
import { chargebee } from "src/adapters/chargebee";
import { createFakeChargebee } from "src/adapters/fakeChargebee.fixture";
import { createFakeCreem } from "src/adapters/fakeCreem.fixture";
import { createFakeDodoPayments } from "src/adapters/fakeDodoPayments.fixture";
import {
  createFakeLemonSqueezy,
  fakeNumbers,
} from "src/adapters/fakeLemonSqueezy.fixture";
import { createFakePaddle } from "src/adapters/fakePaddle.fixture";
import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";
import { paddle } from "src/adapters/paddle";
import { createFakePolar } from "src/adapters/fakePolar.fixture";
import { createFakeRevenueCat } from "src/adapters/fakeRevenueCat.fixture";
import {
  createFakeCustomers,
  fakeCustomers,
} from "src/adapters/fakeCustomers.fixture";
import { createFakeStripe } from "src/adapters/fakeStripe.fixture";
import { polar } from "src/adapters/polar";
import { revenuecat } from "src/adapters/revenuecat";
import { stripe } from "src/adapters/stripe";

export const webhook = {
  secrets: ["whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw"],
};

const plans = { premium: { products: ["prod_1"], once: ["life_1"] } };

export const createFakeAdapters = () => {
  const shops = {
    revenuecat: createFakeRevenueCat(),
    polar: createFakePolar(),
    stripe: createFakeStripe(),
    adapty: createFakeAdapty(),
    paddle: createFakePaddle(),
    lemonsqueezy: createFakeLemonSqueezy(),
    dodopayments: createFakeDodoPayments(),
    creem: createFakeCreem(),
    chargebee: createFakeChargebee(),
  };

  return {
    shops,
    adapters: {
      revenuecat: revenuecat({
        apiKey: "sk_test",
        webhook,
        plans: { premium: "pro" },
        fetch: shops.revenuecat.client,
      }),
      polar: polar({
        sdk: shops.polar.client,
        webhook,
        plans: { premium: { benefit: "ben_1", products: ["prod_1"] } },
      }),
      stripe: stripe({
        sdk: shops.stripe.client,
        webhook,
        customers: fakeCustomers,
        plans: { premium: { products: ["prod_1"] } },
      }),
      adapty: adapty({
        apiKey: "sk_test",
        webhook,
        plans: { premium: "pro" },
        fetch: shops.adapty.client,
      }),
      paddle: paddle({
        sdk: shops.paddle.client,
        webhook,
        customers: createFakeCustomers("ctm_"),
        plans,
      }),
      lemonsqueezy: lemonsqueezy({
        apiKey: "sk_test",
        webhook,
        customers: fakeNumbers,
        plans: { premium: { variants: ["101"], once: ["103"] } },
        fetch: shops.lemonsqueezy.client,
      }),
      dodopayments: dodopayments({
        sdk: shops.dodopayments.client,
        webhook,
        customers: createFakeCustomers("cus_"),
        plans,
      }),
      chargebee: chargebee({
        sdk: shops.chargebee.client,
        webhook: { secrets: ["perk:a long password"] },
        plans: { premium: { prices: ["month"] } },
      }),
      creem: creem({
        sdk: shops.creem.client,
        webhook,
        customers: createFakeCustomers("cust_"),
        plans,
      }),
    },
  };
};
