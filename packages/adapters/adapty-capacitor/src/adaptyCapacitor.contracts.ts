import { entitlement, Perk } from "@priemskiyyy/perk";
import { adapty } from "@adapty/capacitor";
import type { AdaptyAccessLevel, AdaptyProfile } from "@adapty/capacitor";
import { expectTypeOf } from "vitest";

import { adaptyCapacitor } from "src/adaptyCapacitor";
import type { AdaptyCapacitorLike } from "src/types/AdaptyCapacitorLike";

export const sdk: AdaptyCapacitorLike<AdaptyProfile> = adapty;

export const perk = new Perk({
  adapter: adaptyCapacitor({ sdk: adapty }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof adapty | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<AdaptyProfile | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<AdaptyAccessLevel | null>();

export const makePurchase = perk.native.get()?.makePurchase;

// @ts-expect-error -- an object that is not the Adapty Capacitor plugin is refused.
adaptyCapacitor({ sdk: { getProfile: async () => ({ profileId: "p" }) } });
