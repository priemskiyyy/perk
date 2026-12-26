import { entitlement, Perk } from "@priemskiyyy/perk";
import { Purchases } from "@revenuecat/purchases-capacitor";
import type {
  CustomerInfo,
  PurchasesEntitlementInfo,
} from "@revenuecat/purchases-capacitor";
import { expectTypeOf } from "vitest";

import { revenuecatCapacitor } from "src/revenuecatCapacitor";
import type { RevenueCatCapacitorLike } from "src/types/RevenueCatCapacitorLike";

export const sdk: RevenueCatCapacitorLike<CustomerInfo> = Purchases;

export const perk = new Perk({
  adapter: revenuecatCapacitor({ sdk: Purchases }),
  schema: { premium: entitlement(), exports: entitlement({ key: "pro" }) },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof Purchases | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<CustomerInfo | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<PurchasesEntitlementInfo | null>();

export const restore = perk.native.get()?.restorePurchases;

// @ts-expect-error -- an object that is not the RevenueCat Capacitor plugin is refused.
revenuecatCapacitor({ sdk: { getAppUserID: async () => "user" } });
