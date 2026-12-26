import { entitlement, Perk } from "@priemskiyyy/perk";
import type Chargebee from "chargebee";
import type { CustomerEntitlement } from "chargebee";
import { expectTypeOf } from "vitest";

import { chargebee } from "src/chargebee";
import type { ChargebeeLike } from "src/types/ChargebeeLike";

declare const client: Chargebee;

export const sdk: ChargebeeLike<CustomerEntitlement> = client;

export const perk = new Perk({
  adapter: chargebee({ sdk: client, customer: "cust_123" }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<Chargebee | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<
  readonly CustomerEntitlement[] | null
>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<CustomerEntitlement | null>();

export const cancelSubscription =
  perk.native.get()?.subscription.cancelForItems;

// @ts-expect-error -- an object that is not the Chargebee client is refused.
chargebee({ sdk: { customerEntitlement: {} }, customer: "cust_123" });
