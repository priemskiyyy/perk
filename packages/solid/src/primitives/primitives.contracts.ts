import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type {
  EntitlementAccess,
  EntitlementSchema,
  LimitAmount,
  PerkStatus,
} from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockEntitlement } from "@priemskiyyy/perk/mock";
import type { Accessor } from "solid-js";
import { expectTypeOf } from "vitest";

import type { PerkProviderProps } from "src/context/PerkProvider";
import { useEntitlement } from "src/primitives/useEntitlement";
import { useEntitlementStatus } from "src/primitives/useEntitlementStatus";
import { useLimit } from "src/primitives/useLimit";
import { useNativeEntitlement } from "src/primitives/useNativeEntitlement";
import { usePerk } from "src/primitives/usePerk";
import { usePerkStatus } from "src/primitives/usePerkStatus";
import type {
  RegisteredKey,
  RegisteredLimitKey,
  RegisteredNativeEntitlement,
  RegisteredSchema,
} from "src/types/Register";

const typed = new Perk({
  adapter: createMockAdapter().adapter,
  schema: { premium: entitlement(), widgets: limit() },
});

expectTypeOf(typed).toExtend<PerkProviderProps["perk"]>();

export const useTypeContracts = () => {
  expectTypeOf<RegisteredSchema>().toEqualTypeOf<EntitlementSchema>();
  expectTypeOf<RegisteredKey>().toEqualTypeOf<string>();
  expectTypeOf<RegisteredLimitKey>().toEqualTypeOf<string>();
  expectTypeOf<RegisteredNativeEntitlement>().toEqualTypeOf<unknown>();

  expectTypeOf(
    useNativeEntitlement(typed.entitlement("premium")),
  ).toEqualTypeOf<Accessor<MockEntitlement | null>>();
  expectTypeOf(
    useNativeEntitlement(() => typed.entitlement("premium")),
  ).toEqualTypeOf<Accessor<MockEntitlement | null>>();
  expectTypeOf(useNativeEntitlement("premium")).toEqualTypeOf<
    Accessor<unknown>
  >();
  expectTypeOf(useEntitlement(() => "premium")).toEqualTypeOf<
    Accessor<EntitlementAccess>
  >();
  expectTypeOf(
    useEntitlementStatus(typed.entitlement("premium")),
  ).toEqualTypeOf<Accessor<PerkStatus>>();
  expectTypeOf(usePerkStatus()).toEqualTypeOf<Accessor<PerkStatus>>();
  expectTypeOf(
    usePerk()().entitlement("anything").get(),
  ).toEqualTypeOf<EntitlementAccess>();

  expectTypeOf(useLimit(typed.limit("widgets"))).toEqualTypeOf<
    Accessor<LimitAmount | "unknown">
  >();
  expectTypeOf(useLimit(() => "widgets")).toEqualTypeOf<
    Accessor<LimitAmount | "unknown">
  >();

  // @ts-expect-error -- an entitlement is a handle or a name.
  useEntitlement(7);
  // @ts-expect-error -- an entitlement says yes or no, and a limit says how many.
  useLimit(typed.entitlement("premium"));
  // @ts-expect-error -- an amount is not a decision.
  useEntitlement(typed.limit("widgets"));
};
