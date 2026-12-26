import { entitlement, Perk } from "@priemskiyyy/perk";
import { SuperwallExpoModule } from "expo-superwall";
import type { SubscriptionStatus } from "expo-superwall";
import { expectTypeOf } from "vitest";

import { superwall } from "src/superwall";
import type { SuperwallEntitlementLike } from "src/types/SuperwallEntitlementLike";
import type { SuperwallLike } from "src/types/SuperwallLike";
import type { SuperwallSubscriptionStatusLike } from "src/types/SuperwallSubscriptionStatusLike";

export const sdk: SuperwallLike = SuperwallExpoModule;

export const toSubscriptionStatusLike = (
  status: SubscriptionStatus,
): SuperwallSubscriptionStatusLike => status;

export const perk = new Perk({
  adapter: superwall({ sdk: SuperwallExpoModule }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<
  typeof SuperwallExpoModule | null
>();
expectTypeOf(
  perk.snapshot.get(),
).toEqualTypeOf<SuperwallSubscriptionStatusLike | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<SuperwallEntitlementLike | null>();

export const registerPlacement = perk.native.get()?.registerPlacement;

// @ts-expect-error -- an object that is not the Superwall module is refused.
superwall({ sdk: { getSubscriptionStatus: async () => ({}) } });
