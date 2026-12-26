import { entitlement, Perk } from "@priemskiyyy/perk";
import Purchases from "react-native-purchases";
import type {
  CustomerInfo,
  PurchasesEntitlementInfo,
} from "react-native-purchases";
import { expectTypeOf } from "vitest";

import { revenuecat } from "src/revenuecat";
import type { RevenueCatLike } from "src/types/RevenueCatLike";

export const sdk: RevenueCatLike<CustomerInfo> = Purchases;

export const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: { premium: entitlement(), exports: entitlement({ key: "pro" }) },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof Purchases | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<CustomerInfo | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<PurchasesEntitlementInfo | null>();

export const restore = perk.native.get()?.restorePurchases;

// @ts-expect-error -- an object that is not the RevenueCat SDK is refused.
revenuecat({ sdk: { getCustomerInfo: async () => ({}) } });
