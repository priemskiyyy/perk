import { entitlement, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { revenuecatRest } from "src/revenuecatRest";
import type { RevenueCatActiveEntitlement } from "src/types/RevenueCatActiveEntitlement";

export const perk = new Perk({
  adapter: revenuecatRest({
    project: { id: "proj1ab2c3d4", key: "sk_example" },
    customer: "user_42",
    fetch: globalThis.fetch,
  }),
  schema: { premium: entitlement() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<
  readonly RevenueCatActiveEntitlement[] | null
>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<RevenueCatActiveEntitlement | null>();

// @ts-expect-error -- the secret key belongs to its project.
revenuecatRest({ project: "proj1ab2c3d4", key: "sk_example", customer: "u" });
