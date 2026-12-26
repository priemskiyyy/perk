import type {
  Paddle,
  SubscriptionStatus as PaddleStatus,
} from "@paddle/paddle-node-sdk";
import type * as april from "@polar-sh/sdk/2026-04";
import type { models, Polar, webhooks } from "@polar-sh/sdk/2026-10";
import type * as january from "@polar-sh/sdk/2027-01";
import type Chargebee from "chargebee";
import type { Subscription as ChargebeeSubscription } from "chargebee";
import type { Creem } from "creem";
import type { SubscriptionStatus as CreemStatus } from "creem/models/components";
import type { TransactionStatus as CreemPayment } from "creem/models/components";
import type DodoPayments from "dodopayments";
import type Stripe from "stripe";
import { expectTypeOf } from "vitest";

import { chargebee } from "src/adapters/chargebee";
import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { fakeCustomers } from "src/adapters/fakeCustomers.fixture";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";
import { paddle } from "src/adapters/paddle";
import { polar } from "src/adapters/polar";
import { revenuecat } from "src/adapters/revenuecat";
import { stripe } from "src/adapters/stripe";
import type { ChargebeeLike } from "src/types/ChargebeeLike";
import type { CreemLike } from "src/types/CreemLike";
import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { PaddleLike } from "src/types/PaddleLike";
import type { PolarLike } from "src/types/PolarLike";
import type { ShopPlan } from "src/types/ShopPlan";
import type { StripeLike } from "src/types/StripeLike";
import type {
  CHARGEBEE_STATES,
  CREEM_PAYMENTS,
  CREEM_STATES,
  DODO_PAYMENTS_STATES,
  PADDLE_STATES,
  STRIPE_STATES,
} from "src/utils/constants/states";

declare const polarClient: Polar;
declare const stripeClient: Stripe;

const webhook = { secrets: ["whsec_example"] };

export const polarSdk: PolarLike = polarClient;

declare const olderClient: april.Polar;
declare const newerClient: january.Polar;

export const otherVersions: PolarLike[] = [olderClient, newerClient];

export const everyStatus: Readonly<
  Record<models.SubscriptionStatus, "open" | "over" | "never had it">
> = {
  trialing: "open",
  active: "open",
  past_due: "over",
  unpaid: "over",
  paused: "over",
  canceled: "over",
  trial_ended: "over",
  incomplete: "never had it",
  incomplete_expired: "never had it",
};

type Told = Awaited<ReturnType<typeof webhooks.validateEvent>>;
type Prefixed = Extract<
  Told,
  { type: `${"subscription" | "benefit_grant" | "order"}.${string}` }
>;

expectTypeOf<
  Extract<Told, { type: "customer.state_changed" }>["data"]
>().toHaveProperty("external_id");
expectTypeOf<Prefixed["data"]["customer"]>().toHaveProperty("external_id");

export const stripeSdk: StripeLike = stripeClient;

export const web = polar({
  sdk: polarClient,
  webhook,
  plans: { premium: { benefit: "ben_1", products: ["prod_1"] }, studio: null },
});

expectTypeOf<
  Awaited<ReturnType<typeof web.read>>[number]["plan"]
>().toEqualTypeOf<"premium" | "studio">();
expectTypeOf(web.plans.studio).toEqualTypeOf<null>();

export const phone = revenuecat({
  apiKey: "sk_example",
  webhook,
  plans: { premium: "pro", studio: null },
});

expectTypeOf(phone.plans.premium).toEqualTypeOf<"pro">();

export const checkout = stripe({
  sdk: stripeClient,
  webhook,
  customers: fakeCustomers,
  plans: { premium: { products: ["prod_1"] } },
});

export const withoutBenefit = polar({
  sdk: polarClient,
  webhook,
  // @ts-expect-error -- the benefit decides at Polar, also for whoever paid once.
  plans: { premium: { products: ["prod_1"] } },
});

// @ts-expect-error -- Stripe has ids of its own, and nobody said who is who.
export const strangers = stripe({
  sdk: stripeClient,
  webhook,
  plans: { premium: { products: ["prod_1"] } },
});

export const wrongClient = stripe({
  // @ts-expect-error -- this is the client of another shop.
  sdk: polarClient,
  webhook,
  customers: fakeCustomers,
  plans: { premium: { products: ["prod_1"] } },
});

declare const paddleClient: Paddle;
declare const dodoClient: DodoPayments;
declare const creemClient: Creem;
declare const chargebeeClient: Chargebee;

export const paddleSdk: PaddleLike = paddleClient;
export const dodoSdk: DodoPaymentsLike = dodoClient;
export const creemSdk: CreemLike = creemClient;
export const chargebeeSdk: ChargebeeLike = chargebeeClient;

type Values<TWords> = TWords[keyof TWords];

type Literal<TWord> = TWord extends string
  ? string extends keyof Record<TWord, true>
    ? never
    : TWord
  : never;

expectTypeOf<keyof typeof STRIPE_STATES>().toEqualTypeOf<
  Literal<Stripe.Subscription.Status>
>();
expectTypeOf<keyof typeof PADDLE_STATES>().toEqualTypeOf<PaddleStatus>();
expectTypeOf<keyof typeof CHARGEBEE_STATES>().toEqualTypeOf<
  ChargebeeSubscription["status"]
>();
expectTypeOf<
  keyof typeof DODO_PAYMENTS_STATES
>().toEqualTypeOf<DodoPayments.SubscriptionStatus>();
expectTypeOf<Exclude<keyof typeof CREEM_STATES, "expired">>().toEqualTypeOf<
  Values<typeof CreemStatus>
>();
expectTypeOf<
  Exclude<keyof typeof CREEM_PAYMENTS, "chargeback">
>().toEqualTypeOf<Values<typeof CreemPayment>>();

const products: ShopPlan = { products: ["month"], once: ["life"] };

export const everyShop = [
  paddle({
    sdk: paddleClient,
    webhook,
    customers: fakeCustomers,
    plans: { premium: products },
  }),
  dodopayments({
    sdk: dodoClient,
    webhook,
    customers: fakeCustomers,
    plans: { premium: products },
  }),
  creem({
    sdk: creemClient,
    webhook,
    customers: fakeCustomers,
    plans: { premium: { once: ["life"] } },
  }),
  chargebee({
    sdk: chargebeeClient,
    webhook: { secrets: ["perk:a long password"] },
    plans: { premium: { prices: ["pro-USD-Monthly"] }, studio: null },
  }),
  lemonsqueezy({
    apiKey: "key",
    webhook,
    customers: fakeCustomers,
    plans: { premium: { variants: ["101"] } },
  }),
];

export const soldAsNothing = paddle({
  sdk: paddleClient,
  webhook,
  customers: fakeCustomers,
  // @ts-expect-error -- a plan that is not sold there is `null`.
  plans: { premium: {} },
});

export const wrongWord = lemonsqueezy({
  apiKey: "key",
  webhook,
  customers: fakeCustomers,
  // @ts-expect-error -- Lemon Squeezy sells variants, and a product there has many.
  plans: { premium: { products: ["1"] } },
});
