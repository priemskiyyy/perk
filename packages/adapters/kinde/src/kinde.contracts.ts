import * as kindeUtils from "@kinde/js-utils";
import type { getEntitlementsResponse } from "@kinde/js-utils";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { kinde } from "src/kinde";
import type { KindeLike } from "src/types/KindeLike";

export const sdk: KindeLike<getEntitlementsResponse> = kindeUtils;

export const perk = new Perk({
  adapter: kinde({ sdk: kindeUtils }),
  schema: { sso: entitlement(), exports: limit() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<typeof kindeUtils | null>();
expectTypeOf(
  perk.snapshot.get(),
).toEqualTypeOf<getEntitlementsResponse | null>();
expectTypeOf(perk.entitlement("sso").native.get()).toEqualTypeOf<
  readonly getEntitlementsResponse["entitlements"][number][] | null
>();

// @ts-expect-error -- an object that is not Kinde's library is refused.
kinde({ sdk: {} });
