import { entitlement, Perk } from "@priemskiyyy/perk";
import Qonversion from "@qonversion/react-native-sdk";
import type { Entitlement, QonversionApi } from "@qonversion/react-native-sdk";
import { expectTypeOf } from "vitest";

import { qonversion } from "src/qonversion";
import type { QonversionLike } from "src/types/QonversionLike";

export const sdk: QonversionLike<Entitlement> = Qonversion.getSharedInstance();

export const perk = new Perk({
  adapter: qonversion({ sdk: Qonversion.getSharedInstance() }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<QonversionApi | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<ReadonlyMap<
  string,
  Entitlement
> | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<Entitlement | null>();

export const restore = perk.native.get()?.restore;

// @ts-expect-error -- an object that is not the Qonversion SDK is refused.
qonversion({ sdk: { checkEntitlements: async () => new Map() } });
