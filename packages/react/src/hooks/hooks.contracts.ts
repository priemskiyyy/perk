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

import type { PerkProviderProps } from "src/context/PerkProvider";
import { useEntitlement } from "src/hooks/useEntitlement";
import { useEntitlementStatus } from "src/hooks/useEntitlementStatus";
import { useLimit } from "src/hooks/useLimit";
import { useNativeEntitlement } from "src/hooks/useNativeEntitlement";
import { usePerk } from "src/hooks/usePerk";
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
  ).toEqualTypeOf<MockEntitlement | null>();
  expectTypeOf(useNativeEntitlement("premium")).toEqualTypeOf<unknown>();
  expectTypeOf(useEntitlement("premium")).toEqualTypeOf<EntitlementAccess>();
  expectTypeOf(
    useEntitlementStatus(typed.entitlement("premium")),
  ).toEqualTypeOf<PerkStatus>();
  expectTypeOf(
    usePerk().entitlement("anything").get(),
  ).toEqualTypeOf<EntitlementAccess>();

  expectTypeOf(useLimit(typed.limit("widgets"))).toEqualTypeOf<
    LimitAmount | "unknown"
  >();
  expectTypeOf(useLimit("widgets")).toEqualTypeOf<LimitAmount | "unknown">();

  // @ts-expect-error -- an entitlement is a handle or a name.
  useEntitlement(7);
  // @ts-expect-error -- an entitlement says yes or no, and a limit says how many.
  useLimit(typed.entitlement("premium"));
  // @ts-expect-error -- an amount is not a decision.
  useEntitlement(typed.limit("widgets"));
};
