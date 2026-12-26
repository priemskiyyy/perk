import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { http } from "src/http";
import { remembered } from "src/remembered";

type ApiEntitlement = {
  access: "granted" | "denied";
  recheckAt: number | null;
  plan: string;
};

type ApiSnapshot = {
  identity: { id: string | null; key: string };
  entitlements: Record<string, ApiEntitlement>;
};

declare const api: {
  entitlements: (options: { signal: AbortSignal }) => Promise<ApiSnapshot>;
};

export const perk = new Perk({
  adapter: http({ request: ({ signal }) => api.entitlements({ signal }) }),
  schema: { premium: entitlement() },
});

declare const signal: AbortSignal;

expectTypeOf(perk.native.get()).toEqualTypeOf<null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<ApiSnapshot | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<ApiEntitlement | null>();

export const literal = http({
  request: () => ({
    identity: { id: null, key: "guest" },
    entitlements: { premium: { access: "granted" } },
  }),
});

http({
  request: () => ({
    identity: { id: null, key: "guest" },
    // @ts-expect-error -- a decision is unknown, granted or denied.
    entitlements: { premium: { access: "yes" } },
  }),
});

// @ts-expect-error -- an answer names the subject it belongs to.
http({ request: () => ({ entitlements: {} }) });

export const limited = new Perk({
  adapter: http({
    request: remembered({
      request: ({ signal }) => api.entitlements({ signal }),
      storage: { read: () => null, write: () => {} },
    }),
    watch: () => () => {},
  }),
  schema: { premium: entitlement(), widgets: limit() },
});

expectTypeOf(limited.limit("widgets").get()).toEqualTypeOf<
  number | "unlimited" | "unknown"
>();

http({
  request: () => ({
    identity: { id: null, key: "guest" },
    // @ts-expect-error -- an amount is a number or "unlimited".
    entitlements: { widgets: { access: "granted", limit: "many" } },
  }),
});

// @ts-expect-error -- whoever watches says how to stop.
http({ request: () => api.entitlements({ signal }), watch: () => {} });

remembered({
  request: () => api.entitlements({ signal }),
  // @ts-expect-error -- memory without a place to write is none.
  storage: { read: () => null },
});
