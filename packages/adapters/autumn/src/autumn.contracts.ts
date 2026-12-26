import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type { Autumn, CheckResponse } from "autumn-js";
import { expectTypeOf } from "vitest";

import { autumn } from "src/autumn";
import type { AutumnLike } from "src/types/AutumnLike";

declare const client: Autumn;

export const sdk: AutumnLike<CheckResponse> = client;

export const perk = new Perk({
  adapter: autumn({ sdk: client, customer: "user_42" }),
  schema: { premium: entitlement(), messages: limit() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<Autumn | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<CheckResponse | null>();

// @ts-expect-error -- an object that is not the Autumn client is refused.
autumn({ sdk: { customers: {} }, customer: "user_42" });
