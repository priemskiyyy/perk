import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type {
  EntitlementAccess,
  EntitlementSchema,
  LimitAmount,
  PerkStatus,
} from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockEntitlement } from "@priemskiyyy/perk/mock";
import { expectTypeOf } from "vitest";
import { shallowRef } from "vue";
import type { ComputedRef } from "vue";

import { useEntitlement } from "src/composables/useEntitlement";
import { useEntitlementStatus } from "src/composables/useEntitlementStatus";
import { useLimit } from "src/composables/useLimit";
import { useNativeEntitlement } from "src/composables/useNativeEntitlement";
import { usePerk } from "src/composables/usePerk";
import { usePerkStatus } from "src/composables/usePerkStatus";
import type { PerkProviderProps } from "src/context/PerkProvider";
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
  ).toEqualTypeOf<ComputedRef<MockEntitlement | null>>();
  expectTypeOf(
    useNativeEntitlement(shallowRef(typed.entitlement("premium"))),
  ).toEqualTypeOf<ComputedRef<MockEntitlement | null>>();
  expectTypeOf(useNativeEntitlement("premium")).toEqualTypeOf<
    ComputedRef<unknown>
  >();
  expectTypeOf(useEntitlement(() => "premium")).toEqualTypeOf<
    ComputedRef<EntitlementAccess>
  >();
  expectTypeOf(
    useEntitlementStatus(typed.entitlement("premium")),
  ).toEqualTypeOf<ComputedRef<PerkStatus>>();
  expectTypeOf(usePerkStatus()).toEqualTypeOf<ComputedRef<PerkStatus>>();
  expectTypeOf(
    usePerk().value.entitlement("anything").get(),
  ).toEqualTypeOf<EntitlementAccess>();

  expectTypeOf(useLimit(typed.limit("widgets"))).toEqualTypeOf<
    ComputedRef<LimitAmount | "unknown">
  >();
  expectTypeOf(useLimit(() => "widgets")).toEqualTypeOf<
    ComputedRef<LimitAmount | "unknown">
  >();

  // @ts-expect-error -- an entitlement is a handle or a name.
  useEntitlement(7);
  // @ts-expect-error -- an entitlement says yes or no, and a limit says how many.
  useLimit(typed.entitlement("premium"));
  // @ts-expect-error -- an amount is not a decision.
  useEntitlement(typed.limit("widgets"));
};
