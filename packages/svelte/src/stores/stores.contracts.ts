import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type {
  EntitlementAccess,
  LimitAmount,
  PerkStatus,
} from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockEntitlement } from "@priemskiyyy/perk/mock";
import type { Readable } from "svelte/store";
import { expectTypeOf } from "vitest";

import { getPerk } from "src/context/getPerk";
import { entitlementStatusStore } from "src/stores/entitlementStatusStore";
import { entitlementStore } from "src/stores/entitlementStore";
import { limitStore } from "src/stores/limitStore";
import { nativeEntitlementStore } from "src/stores/nativeEntitlementStore";
import { perkStatusStore } from "src/stores/perkStatusStore";

const typed = new Perk({
  adapter: createMockAdapter().adapter,
  schema: { premium: entitlement(), widgets: limit() },
});

export const typeContracts = () => {
  const premium = typed.entitlement("premium");

  expectTypeOf(entitlementStore(premium)).toEqualTypeOf<
    Readable<EntitlementAccess>
  >();
  expectTypeOf(
    entitlementStore("premium", (access) => access === "granted"),
  ).toEqualTypeOf<Readable<boolean>>();
  expectTypeOf(entitlementStatusStore(premium)).toEqualTypeOf<
    Readable<PerkStatus>
  >();
  expectTypeOf(
    entitlementStatusStore(premium, (status) => status.state),
  ).toEqualTypeOf<Readable<PerkStatus["state"]>>();
  expectTypeOf(nativeEntitlementStore(premium)).toEqualTypeOf<
    Readable<MockEntitlement | null>
  >();
  expectTypeOf(nativeEntitlementStore("premium")).toEqualTypeOf<
    Readable<unknown>
  >();
  expectTypeOf(perkStatusStore()).toEqualTypeOf<Readable<PerkStatus>>();
  expectTypeOf(
    getPerk().entitlement("anything").get(),
  ).toEqualTypeOf<EntitlementAccess>();

  expectTypeOf(limitStore(typed.limit("widgets"))).toEqualTypeOf<
    Readable<LimitAmount | "unknown">
  >();
  expectTypeOf(limitStore("widgets", (amount) => amount === 0)).toEqualTypeOf<
    Readable<boolean>
  >();

  // @ts-expect-error -- an entitlement says yes or no, and a limit says how many.
  limitStore(premium);
  // @ts-expect-error -- an amount is not a decision.
  entitlementStore(typed.limit("widgets"));
  // @ts-expect-error -- a selection receives the access, not a number.
  entitlementStore(premium, (access: number) => access);
  // @ts-expect-error -- stores observe, they cannot be written.
  entitlementStore(premium).set("granted");
};
