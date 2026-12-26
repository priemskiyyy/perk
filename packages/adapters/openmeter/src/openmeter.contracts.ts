import type { OpenMeter } from "@openmeter/sdk";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { openmeter } from "src/openmeter";
import type { OpenMeterLike } from "src/types/OpenMeterLike";

declare const client: OpenMeter;

export const sdk: OpenMeterLike = client;

type Access = NonNullable<
  Awaited<ReturnType<OpenMeter["customers"]["getAccess"]>>
>;

export const perk = new Perk({
  adapter: openmeter({ sdk: client, customer: "user_42" }),
  schema: { premium: entitlement(), exports: limit() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<OpenMeter | null>();
expectTypeOf(perk.entitlement("premium").native.get()).toEqualTypeOf<
  Access["entitlements"][string] | null
>();

// @ts-expect-error -- an object that is not the OpenMeter client is refused.
openmeter({ sdk: { customers: {} }, customer: "user_42" });
