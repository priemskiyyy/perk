import {
  createEntitlementAdapter,
  entitlement,
  limit,
  Perk,
} from "@priemskiyyy/perk";
import type {
  AdapterSnapshot,
  EntitlementAccess,
  EntitlementAdapter,
  LimitAmount,
  ObservableValue,
  PerkStatus,
} from "@priemskiyyy/perk";
import { createMockAdapter } from "@priemskiyyy/perk/mock";
import type { MockEntitlement, MockProvider } from "@priemskiyyy/perk/mock";
import { adapty } from "@priemskiyyy/perk-adapty";
import { PerkDevtools } from "@priemskiyyy/perk-devtools";
import { http, remembered } from "@priemskiyyy/perk-http";
import {
  useEntitlement as useSolidEntitlement,
  useLimit as useSolidLimit,
} from "@priemskiyyy/perk-solid";
import { entitlementStore, limitStore } from "@priemskiyyy/perk-svelte";
import {
  useEntitlement as useVueEntitlement,
  useLimit as useVueLimit,
} from "@priemskiyyy/perk-vue";
import type { Accessor } from "solid-js";
import type { Readable } from "svelte/store";
import type { ComputedRef } from "vue";
import {
  PerkProvider,
  useEntitlement,
  useEntitlementStatus,
  useLimit,
  useNativeEntitlement,
  usePerk,
  usePerkStatus,
} from "@priemskiyyy/perk-react";
import type {
  RegisteredKey,
  RegisteredLimitKey,
  RegisteredNativeEntitlement,
} from "@priemskiyyy/perk-react";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import {
  adapty as adaptyShop,
  chargebee as chargebeeShop,
  creem,
  dodopayments,
  lemonsqueezy,
  memory,
  paddle,
  PerkServer,
  polar,
  revenuecat as revenuecatShop,
  stripe as stripeShop,
} from "@priemskiyyy/perk-server";
import type { Change, Snapshot } from "@priemskiyyy/perk-server";
import { effect } from "@priemskiyyy/perk-server/effect";
import { hono } from "@priemskiyyy/perk-server/hono";
import {
  createMockAdapter as createMockShop,
  createTestPerk,
} from "@priemskiyyy/perk-server/mock";
import { createPlayground } from "@priemskiyyy/perk-server/play";
import { kysely } from "@priemskiyyy/perk-server/kysely";
import { pg } from "@priemskiyyy/perk-server/pg";
import { pglite } from "@priemskiyyy/perk-server/pglite";
import { postgres, tables } from "@priemskiyyy/perk-server/postgres";
import { prisma } from "@priemskiyyy/perk-server/prisma";
import { web } from "@priemskiyyy/perk-server/web";
import { Relay } from "@priemskiyyy/relay";
import { memory as jobs } from "@priemskiyyy/relay/testing";
import { Effect } from "effect";
import { Hono } from "hono";

type Equal<TLeft, TRight> =
  (<T>() => T extends TLeft ? 1 : 2) extends <T>() => T extends TRight ? 1 : 2
    ? true
    : false;

const expectType = <TCheck extends true>(check: TCheck) => check;

const expectExact =
  <TExpected,>() =>
  <TValue,>(_: TValue, check: Equal<TValue, TExpected>) =>
    check;

declare const purchases: Parameters<typeof revenuecat>[0]["sdk"];
declare const adaptySdk: Parameters<typeof adapty>[0]["sdk"];

export const perk = new Perk({
  adapter: createMockAdapter({ entitlements: { premium: "granted" } }).adapter,
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
    widgets: limit(),
  },
});

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}

expectType<Equal<RegisteredKey, "premium" | "exports">>(true);
expectType<Equal<RegisteredLimitKey, "widgets">>(true);
expectType<Equal<RegisteredNativeEntitlement, MockEntitlement>>(true);
expectType<Equal<ReturnType<typeof perk.native.get>, MockProvider | null>>(
  true,
);

export const View = () => {
  const access: EntitlementAccess = useEntitlement("premium");
  const status: PerkStatus = usePerkStatus();
  const record: MockEntitlement | null = useNativeEntitlement("exports");
  const shared = useEntitlementStatus(perk.entitlement("premium"));

  usePerk().entitlement("exports");
  // @ts-expect-error -- "gold" is not a declared entitlement.
  useEntitlement("gold");

  const amount: LimitAmount | "unknown" = useLimit("widgets");

  // @ts-expect-error -- "premium" says yes or no, not how many.
  useLimit("premium");

  return (
    <span>
      {access + status.state + shared.state + `${record?.access}` + amount}
    </span>
  );
};

export const Root = () => (
  <PerkProvider perk={perk}>
    <View />
  </PerkProvider>
);

export const withRevenueCat = new Perk({
  adapter: revenuecat({ sdk: purchases }),
  schema: { premium: entitlement() },
});
export const withAdapty = new Perk({
  adapter: adapty({ sdk: adaptySdk }),
  schema: { premium: entitlement() },
});

const premiumOnly = { premium: entitlement() };

export const limitWithoutAmounts = new Perk({
  // @ts-expect-error -- RevenueCat knows no amounts, so a limit over it would stay unknown for ever.
  adapter: revenuecat({ sdk: purchases }),
  schema: { widgets: limit() },
});

export const withHttp = new Perk({
  adapter: http({
    request: async () => ({
      identity: { id: "user_42", key: "user_42" },
      entitlements: { premium: { access: "granted", plan: "pro" } },
    }),
  }),
  schema: premiumOnly,
});

expectType<
  Equal<
    ReturnType<typeof withHttp.entitlement>["native"],
    ObservableValue<{
      access: "granted";
      plan: string;
    } | null>
  >
>(true);

export const withMemory = new Perk({
  adapter: http({
    request: remembered({
      request: async () => ({
        identity: { id: "user_42", key: "user_42" },
        entitlements: { widgets: { access: "granted", limit: 5 } },
      }),
      storage: { read: () => null, write: () => {} },
    }),
    watch: (invalidate) => {
      invalidate();

      return () => {};
    },
  }),
  schema: { widgets: limit() },
});

export const frameworkAmounts = (): [
  ComputedRef<LimitAmount | "unknown">,
  Accessor<LimitAmount | "unknown">,
  Readable<LimitAmount | "unknown">,
] => [
  useVueLimit(perk.limit("widgets")),
  useSolidLimit(perk.limit("widgets")),
  limitStore(perk.limit("widgets")),
];

export const frameworkReads = (): [
  ComputedRef<EntitlementAccess>,
  Accessor<EntitlementAccess>,
  Readable<EntitlementAccess>,
] => [
  useVueEntitlement(perk.entitlement("premium")),
  useSolidEntitlement(perk.entitlement("premium")),
  entitlementStore(perk.entitlement("premium")),
];

export const server = new PerkServer({
  schema: { premium: entitlement(), widgets: limit() },
  plans: {
    free: { premium: false, widgets: 1 },
    pro: { premium: true, widgets: "unlimited" },
  },
  store: memory(),
  owners: ["user", "team"],
  adapters: { web: createMockShop({ plans: { pro: "pro" } }).adapter },
});

export const relay = new Relay({ store: jobs(), jobs: { perk: server.jobs } });

export const worker = relay.worker({
  perk: {
    changed: async (change) => {
      expectExact<Change<"user" | "team", "pro", "web" | "gift">>()(
        change,
        true,
      );
    },
  },
});

const door = hono({
  perk: server,
  jobs: relay.jobs.perk,
  owners: () => [{ type: "user", id: "ada" }],
});

export const api = new Hono()
  .route("/perk", door.routes)
  .get("/premium", door.need("premium"), (context) => context.text("yes"));

// @ts-expect-error -- a limit needs to know how many there are.
door.need("widgets");

const anywhere = web({
  perk: server,
  jobs: relay.jobs.perk,
  owners: () => null,
});

export const GET: (request: Request) => Promise<Response> = anywhere.handle;

export const refuse = async (request: Request): Promise<Response | null> =>
  anywhere.need(request, "widgets", { used: 1 });

// @ts-expect-error -- a limit needs to know how many there are.
anywhere.need(new Request("https://perk.test"), "widgets");

export const program = effect({
  perk: server,
  owners: Effect.succeed([{ type: "user", id: "ada" }]),
}).need("widgets", { used: 1 });

// @ts-expect-error -- there are no companies here.
server.for({ type: "company", id: "1" });

// @ts-expect-error -- "gold" is no plan.
server.for({ type: "user", id: "ada" }).owns("gold");

export const story = createTestPerk(server)
  .customer("ada")
  .buy("pro", { at: "web" });

export const played = createPlayground(server)
  .customer("ada")
  .subscription.cancel();

export const shops = {
  adapty: adaptyShop,
  chargebee: chargebeeShop,
  creem,
  dodopayments,
  lemonsqueezy,
  paddle,
  polar,
  revenuecat: revenuecatShop,
  stripe: stripeShop,
};

export const stores = { kysely, pg, pglite, postgres, prisma, tables };

export const overServer = new Perk({
  adapter: http({
    request: async (): Promise<Snapshot> =>
      server.for({ type: "user", id: "ada" }).snapshot(),
  }),
  schema: { premium: entitlement(), widgets: limit() },
});

export const inspector = new PerkDevtools({ perk, native: false });

export const backend: EntitlementAdapter<
  { version: string },
  { plan: string },
  null
> = createEntitlementAdapter({
  name: "backend",
  open: () => ({
    native: { version: "1" },
    read: async (): Promise<AdapterSnapshot<{ plan: string }, null>> => ({
      identity: { id: "user_42", key: "user_42" },
      native: { plan: "pro" },
      entitlement: () => ({ access: "granted", native: null, recheckAt: null }),
      evidence: {
        source: "network",
        issuedAt: null,
        revalidatedAt: Date.now(),
        integrity: "unknown",
      },
    }),
    dispose: () => {},
  }),
});
