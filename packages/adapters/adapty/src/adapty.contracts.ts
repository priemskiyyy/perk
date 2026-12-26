import { entitlement, Perk } from "@priemskiyyy/perk";
import { adapty as adaptySdk } from "react-native-adapty";
import type { AdaptyAccessLevel, AdaptyProfile } from "react-native-adapty";
import { expectTypeOf } from "vitest";

import { adapty } from "src/adapty";
import type { AdaptyLike } from "src/types/AdaptyLike";

export const sdk: AdaptyLike<AdaptyProfile> = adaptySdk;

export const perk = new Perk({
  adapter: adapty({ sdk: adaptySdk }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof adaptySdk | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<AdaptyProfile | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<AdaptyAccessLevel | null>();

export const makePurchase = perk.native.get()?.makePurchase;

// @ts-expect-error -- an object that is not the Adapty SDK is refused.
adapty({ sdk: { getProfile: async () => ({ profileId: "p" }) } });
