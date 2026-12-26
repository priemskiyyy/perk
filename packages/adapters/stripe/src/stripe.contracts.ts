import { entitlement, Perk } from "@priemskiyyy/perk";
import type Stripe from "stripe";
import { expectTypeOf } from "vitest";

import { stripe } from "src/stripe";
import type { StripeLike } from "src/types/StripeLike";

declare const client: Stripe;

export const sdk: StripeLike<Stripe.Entitlements.ActiveEntitlement> = client;

export const perk = new Perk({
  adapter: stripe({ sdk: client, customer: "cus_123" }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<Stripe | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<
  readonly Stripe.Entitlements.ActiveEntitlement[] | null
>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<Stripe.Entitlements.ActiveEntitlement | null>();

export const createSubscription = perk.native.get()?.subscriptions.create;

// @ts-expect-error -- an object that is not the Stripe client is refused.
stripe({ sdk: { entitlements: {} }, customer: "cus_123" });
