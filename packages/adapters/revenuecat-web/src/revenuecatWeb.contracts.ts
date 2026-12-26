import { entitlement, Perk } from "@priemskiyyy/perk";
import { Purchases } from "@revenuecat/purchases-js";
import type { CustomerInfo, EntitlementInfo } from "@revenuecat/purchases-js";
import { expectTypeOf } from "vitest";

import { revenuecatWeb } from "src/revenuecatWeb";
import type { RevenueCatWebLike } from "src/types/RevenueCatWebLike";

export const sdk: RevenueCatWebLike<CustomerInfo> = Purchases;

export const perk = new Perk({
  adapter: revenuecatWeb({ sdk: Purchases }),
  schema: { premium: entitlement(), exports: entitlement({ key: "pro" }) },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof Purchases | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<CustomerInfo | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<EntitlementInfo | null>();

export const purchase = perk.native.get()?.getSharedInstance().purchase;

export const refuseInstance = (purchases: Purchases) =>
  // @ts-expect-error -- the adapter takes the Purchases class, not a configured instance.
  revenuecatWeb({ sdk: purchases });
