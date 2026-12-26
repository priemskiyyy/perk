import { entitlement, Perk } from "@priemskiyyy/perk";
import type { BooleanEntitlement, StiggClient } from "@stigg/js-client-sdk";
import { expectTypeOf } from "vitest";

import { stigg } from "src/stigg";
import type { StiggLike } from "src/types/StiggLike";

declare const client: StiggClient;

export const sdk: StiggLike<BooleanEntitlement> = client;

export const perk = new Perk({
  adapter: stigg({ sdk: client }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<StiggClient | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<{
  readonly [featureId: string]: BooleanEntitlement;
} | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<BooleanEntitlement | null>();

export const applySubscription = perk.native.get()?.applySubscription;

// @ts-expect-error -- an object that is not the Stigg client is refused.
stigg({ sdk: {} });
