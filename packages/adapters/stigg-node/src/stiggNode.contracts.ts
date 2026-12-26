import { entitlement, Perk } from "@priemskiyyy/perk";
import type { BooleanEntitlement, Stigg } from "@stigg/node-server-sdk";
import { expectTypeOf } from "vitest";

import { stiggNode } from "src/stiggNode";
import type { StiggNodeLike } from "src/types/StiggNodeLike";

declare const client: Stigg;

export const sdk: StiggNodeLike<BooleanEntitlement> = client;

export const perk = new Perk({
  adapter: stiggNode({ sdk: client, customer: "customer-123" }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<Stigg | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<{
  readonly [featureId: string]: BooleanEntitlement;
} | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<BooleanEntitlement | null>();

export const provisionSubscription = perk.native.get()?.provisionSubscription;

// @ts-expect-error -- an object that is not the Stigg client is refused.
stiggNode({ sdk: {}, customer: "customer-123" });
