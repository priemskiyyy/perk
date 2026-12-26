import type { Salable } from "@salable/sdk";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { salable } from "src/salable";
import type { SalableLike } from "src/types/SalableLike";

declare const client: Salable;

type Answer = Awaited<
  ReturnType<Salable["api"]["entitlements"]["check"]["get"]>
>;

type Entry = NonNullable<
  NonNullable<NonNullable<Answer>["data"]>["entitlements"]
>[number];

export const sdk: SalableLike<Entry> = client;

const adapter = salable({ sdk: client, grantee: "user_42", owner: "team_1" });

export const perk = new Perk({ adapter, schema: { premium: entitlement() } });

expectTypeOf(perk.native.get()).toEqualTypeOf<Salable | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<Entry | null>();

// @ts-expect-error -- Salable's entitlements carry no amounts.
new Perk({ adapter, schema: { seats: limit() } });

// @ts-expect-error -- an object that is not the Salable client is refused.
salable({ sdk: { api: {} }, grantee: "user_42" });
