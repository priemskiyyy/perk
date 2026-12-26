import { expectTypeOf } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { EntitlementKey } from "src/types/EntitlementKey";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { LimitKey } from "src/types/LimitKey";
import { createEntitlementAdapter } from "src/utils/createEntitlementAdapter";
import { entitlement } from "src/utils/entitlement";
import { limit } from "src/utils/limit";
import { Perk } from "src/utils/Perk";

const schema = { premium: entitlement(), widgets: limit() };

export const perk = new Perk({ adapter: createMockAdapter().adapter, schema });

expectTypeOf<EntitlementKey<typeof schema>>().toEqualTypeOf<"premium">();
expectTypeOf<LimitKey<typeof schema>>().toEqualTypeOf<"widgets">();
expectTypeOf<EntitlementKey<EntitlementSchema>>().toEqualTypeOf<string>();
expectTypeOf<LimitKey<EntitlementSchema>>().toEqualTypeOf<string>();
expectTypeOf(perk.limit("widgets").get()).toEqualTypeOf<
  number | "unlimited" | "unknown"
>();

export const untyped: Perk = perk;

// @ts-expect-error -- a limit is not an entitlement.
perk.entitlement("widgets");

// @ts-expect-error -- an entitlement has no amount.
perk.limit("premium");

declare const plain: EntitlementAdapter<null, null, null>;

export const withoutLimits = new Perk({
  adapter: plain,
  schema: { premium: entitlement() },
});

export const withoutSupport = new Perk({
  // @ts-expect-error -- this adapter does not say how many, so a limit would stay unknown.
  adapter: plain,
  schema,
});

export const own = new Perk({
  adapter: createEntitlementAdapter<null, null, null>({
    ...plain,
    limits: true,
  }),
  schema,
});
