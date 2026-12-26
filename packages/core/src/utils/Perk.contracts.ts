import { expectTypeOf } from "vitest";

import { createMockAdapter } from "src/mock/createMockAdapter";
import type {
  MockEntitlement,
  MockProvider,
  MockSnapshot,
} from "src/mock/createMockAdapter";
import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { EntitlementKey } from "src/types/EntitlementKey";
import type { PerkStatus } from "src/types/PerkStatus";
import { createEntitlementAdapter } from "src/utils/createEntitlementAdapter";
import { entitlement } from "src/utils/entitlement";
import { Perk } from "src/utils/Perk";

const schema = {
  premium: entitlement(),
  exports: entitlement({ key: "pro_exports" }),
};

export const perk = new Perk({ adapter: createMockAdapter().adapter, schema });

expectTypeOf<EntitlementKey<typeof schema>>().toEqualTypeOf<
  "premium" | "exports"
>();
expectTypeOf(
  perk.entitlement("exports").get(),
).toEqualTypeOf<EntitlementAccess>();
expectTypeOf(perk.status.get()).toEqualTypeOf<PerkStatus>();

// @ts-expect-error -- "pro_exports" is the provider's name, not a declared one.
perk.entitlement("pro_exports");

// @ts-expect-error -- typos are compile errors.
perk.entitlement("premum");

expectTypeOf(perk.native.get()).toEqualTypeOf<MockProvider | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<MockSnapshot | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<MockEntitlement | null>();

export const untyped: Perk = perk;

perk.identity("user_42");
perk.identity(null);

// @ts-expect-error -- undefined is neither.
perk.identity(undefined);

type Api = { entitlements: () => Promise<Record<string, boolean>> };

declare const api: Api;

export const backend: EntitlementAdapter<
  Api,
  Record<string, boolean>,
  null
> = createEntitlementAdapter({
  name: "backend",
  open: () => ({
    native: api,
    read: async (): Promise<AdapterSnapshot<Record<string, boolean>, null>> => {
      const response = await api.entitlements();

      return {
        identity: { id: "user_42", key: "user_42" },
        native: response,
        entitlement: (key) => ({
          access: response[key] === true ? "granted" : "denied",
          native: null,
          recheckAt: null,
        }),
        evidence: {
          source: "network",
          issuedAt: null,
          revalidatedAt: Date.now(),
          integrity: "unknown",
        },
      };
    },
    dispose: () => {},
  }),
});

export const withBackend = new Perk({ adapter: backend, schema });

expectTypeOf(withBackend.native.get()).toEqualTypeOf<Api | null>();
