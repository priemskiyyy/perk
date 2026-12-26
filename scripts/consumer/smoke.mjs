import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import * as core from "@priemskiyyy/perk";
import * as mock from "@priemskiyyy/perk/mock";
import * as adapty from "@priemskiyyy/perk-adapty";
import * as react from "@priemskiyyy/perk-react";
import * as revenuecat from "@priemskiyyy/perk-revenuecat";
import * as adaptyCapacitor from "@priemskiyyy/perk-adapty-capacitor";
import * as autumn from "@priemskiyyy/perk-autumn";
import * as chargebee from "@priemskiyyy/perk-chargebee";
import * as clerk from "@priemskiyyy/perk-clerk";
import * as kinde from "@priemskiyyy/perk-kinde";
import * as openmeter from "@priemskiyyy/perk-openmeter";
import * as recurly from "@priemskiyyy/perk-recurly";
import * as salable from "@priemskiyyy/perk-salable";
import * as schematic from "@priemskiyyy/perk-schematic";
import * as devtools from "@priemskiyyy/perk-devtools";
import * as devtoolsReact from "@priemskiyyy/perk-devtools/react";
import * as devtoolsSolid from "@priemskiyyy/perk-devtools/solid";
import * as devtoolsSvelte from "@priemskiyyy/perk-devtools/svelte";
import * as devtoolsVue from "@priemskiyyy/perk-devtools/vue";
import * as http from "@priemskiyyy/perk-http";
import * as qonversion from "@priemskiyyy/perk-qonversion";
import * as revenuecatCapacitor from "@priemskiyyy/perk-revenuecat-capacitor";
import * as revenuecatRest from "@priemskiyyy/perk-revenuecat-rest";
import * as revenuecatWeb from "@priemskiyyy/perk-revenuecat-web";
import * as solid from "@priemskiyyy/perk-solid";
import * as stigg from "@priemskiyyy/perk-stigg";
import * as stiggNode from "@priemskiyyy/perk-stigg-node";
import * as stripe from "@priemskiyyy/perk-stripe";
import * as superwall from "@priemskiyyy/perk-superwall";
import * as svelte from "@priemskiyyy/perk-svelte";
import * as vue from "@priemskiyyy/perk-vue";
import * as server from "@priemskiyyy/perk-server";
import * as serverEffect from "@priemskiyyy/perk-server/effect";
import * as serverHono from "@priemskiyyy/perk-server/hono";
import * as serverMock from "@priemskiyyy/perk-server/mock";
import * as serverPlay from "@priemskiyyy/perk-server/play";
import * as serverDrizzle from "@priemskiyyy/perk-server/drizzle";
import * as serverKysely from "@priemskiyyy/perk-server/kysely";
import * as serverPg from "@priemskiyyy/perk-server/pg";
import * as serverPglite from "@priemskiyyy/perk-server/pglite";
import * as serverPostgres from "@priemskiyyy/perk-server/postgres";
import * as serverPrisma from "@priemskiyyy/perk-server/prisma";
import * as serverWeb from "@priemskiyyy/perk-server/web";

const surfaces = [
  [
    core,
    ["Perk", "PerkError", "createEntitlementAdapter", "entitlement", "limit"],
  ],
  [mock, ["createMockAdapter", "createTestPerk"]],
  [
    react,
    [
      "PerkProvider",
      "useEntitlement",
      "useEntitlementStatus",
      "useLimit",
      "useNativeEntitlement",
      "usePerk",
      "usePerkStatus",
    ],
  ],
  [revenuecat, ["revenuecat"]],
  [adapty, ["adapty"]],
  [adaptyCapacitor, ["adaptyCapacitor"]],
  [autumn, ["autumn"]],
  [chargebee, ["chargebee"]],
  [clerk, ["clerk"]],
  [kinde, ["kinde"]],
  [openmeter, ["openmeter"]],
  [recurly, ["recurly"]],
  [salable, ["salable"]],
  [schematic, ["schematic"]],
  [devtools, ["PerkDevtools"]],
  [devtoolsReact, ["PerkDevtools"]],
  [devtoolsSolid, ["PerkDevtools"]],
  [devtoolsSvelte, ["createDevtools"]],
  [devtoolsVue, ["PerkDevtools"]],
  [http, ["http", "parseSnapshot", "remembered"]],
  [qonversion, ["qonversion"]],
  [revenuecatCapacitor, ["revenuecatCapacitor"]],
  [revenuecatRest, ["revenuecatRest"]],
  [revenuecatWeb, ["revenuecatWeb"]],
  [
    solid,
    [
      "PerkProvider",
      "useEntitlement",
      "useEntitlementStatus",
      "useLimit",
      "useNativeEntitlement",
      "usePerk",
      "usePerkStatus",
    ],
  ],
  [
    server,
    [
      "PerkServer",
      "adapty",
      "chargebee",
      "creem",
      "dodopayments",
      "lemonsqueezy",
      "memory",
      "paddle",
      "polar",
      "revenuecat",
      "stripe",
    ],
  ],
  [serverEffect, ["AccessUnknown", "LimitReached", "NotIncluded", "effect"]],
  [serverHono, ["hono"]],
  [serverMock, ["createMockAdapter", "createTestPerk", "customers"]],
  [serverPlay, ["createPlayground"]],
  [serverDrizzle, ["drizzle", "tables"]],
  [serverKysely, ["kysely", "tables"]],
  [serverPg, ["pg", "tables"]],
  [serverPglite, ["pglite", "tables"]],
  [serverPostgres, ["postgres", "tables"]],
  [serverPrisma, ["prisma", "tables"]],
  [serverWeb, ["web"]],
  [stigg, ["stigg"]],
  [stiggNode, ["stiggNode"]],
  [stripe, ["stripe"]],
  [superwall, ["superwall"]],
  [
    svelte,
    [
      "entitlementStatusStore",
      "entitlementStore",
      "getPerk",
      "limitStore",
      "nativeEntitlementStore",
      "perkStatusStore",
      "setPerk",
    ],
  ],
  [
    vue,
    [
      "PerkProvider",
      "useEntitlement",
      "useEntitlementStatus",
      "useLimit",
      "useNativeEntitlement",
      "usePerk",
      "usePerkStatus",
    ],
  ],
];

for (const [module, names] of surfaces) {
  assert.deepEqual(Object.keys(module).sort(), names);
  assert.equal("default" in module, false);
}

const provider = mock.createMockAdapter({
  entitlements: { premium: "granted" },
});

const perk = new core.Perk({
  adapter: provider.adapter,
  schema: { premium: core.entitlement() },
});

const Access = () => react.useEntitlement("premium");

assert.equal(
  renderToString(
    createElement(react.PerkProvider, { perk }, createElement(Access)),
  ),
  "unknown",
);
assert.deepEqual(provider.sessions, []);

await perk.start({ identity: "user_42" });
assert.equal(perk.entitlement("premium").get(), "granted");
await perk.identity(null);
assert.equal(provider.identity.id, null);
perk.dispose();
await assert.rejects(
  perk.refresh(),
  (error) => error instanceof core.PerkError && error.code === "DISPOSED",
);

const customerInfoListeners = new Set();
let appUserID = "$RCAnonymousID:1";

const purchases = {
  getCustomerInfo: async () => ({
    entitlements: {
      active: { premium: { isActive: true, expirationDateMillis: null } },
      all: { premium: { isActive: true, expirationDateMillis: null } },
      verification: "VERIFIED",
    },
    requestDate: "2026-09-24T12:00:00.000Z",
  }),
  getAppUserID: async () => appUserID,
  isAnonymous: async () => appUserID.startsWith("$RCAnonymousID:"),
  logIn: async (id) => {
    appUserID = id;
  },
  logOut: async () => {
    appUserID = "$RCAnonymousID:2";
  },
  invalidateCustomerInfoCache: async () => {},
  addCustomerInfoUpdateListener: (listener) =>
    customerInfoListeners.add(listener),
  removeCustomerInfoUpdateListener: (listener) =>
    customerInfoListeners.delete(listener),
};

const withRevenueCat = new core.Perk({
  adapter: revenuecat.revenuecat({ sdk: purchases }),
  schema: { premium: core.entitlement() },
});

await withRevenueCat.start({ identity: "user_42" });
assert.equal(withRevenueCat.entitlement("premium").get(), "granted");
assert.equal(withRevenueCat.status.get().evidence.integrity, "verified");
assert.equal(appUserID, "user_42");
withRevenueCat.dispose();
assert.equal(customerInfoListeners.size, 0);

const profileListeners = new Set();
let profile = { profileId: "profile-1" };

const adaptySdk = {
  getProfile: async () => profile,
  identify: async (customerUserId) => {
    profile = {
      profileId: "profile-1",
      customerUserId,
      accessLevels: { premium: { isActive: true } },
    };
  },
  logout: async () => {
    profile = { profileId: "profile-2" };
  },
  addEventListener: (event, callback) => {
    profileListeners.add(callback);

    return { remove: () => profileListeners.delete(callback) };
  },
};

const withAdapty = new core.Perk({
  adapter: adapty.adapty({ sdk: adaptySdk }),
  schema: { premium: core.entitlement() },
});

await withAdapty.start({ identity: "user_42" });
assert.equal(withAdapty.entitlement("premium").get(), "granted");
await withAdapty.identity(null);
assert.equal(withAdapty.entitlement("premium").get(), "denied");
withAdapty.dispose();
assert.equal(profileListeners.size, 0);

let session = { id: null, key: "anonymous-1" };
let kept = null;
let online = true;

let changed = () => {};

const createLimited = () =>
  new core.Perk({
    adapter: http.http({
      request: http.remembered({
        request: async () => {
          if (!online) {
            throw new Error("offline");
          }

          return {
            identity: { id: "user_42", key: "user_42" },
            entitlements: { widgets: { access: "granted", limit: 5 } },
          };
        },
        storage: {
          read: () => kept,
          write: (text) => {
            kept = text;
          },
        },
      }),
      watch: (invalidate) => {
        changed = invalidate;

        return () => {
          changed = () => {};
        };
      },
    }),
    schema: { widgets: core.limit() },
  });

const beforeTunnel = createLimited();

await beforeTunnel.start();
assert.equal(beforeTunnel.limit("widgets").get(), 5);
beforeTunnel.dispose();
online = false;

const inTunnel = createLimited();

await inTunnel.start();
assert.equal(inTunnel.limit("widgets").get(), 5);
assert.equal(inTunnel.status.get().evidence.source, "cache");
changed();
await assert.rejects(
  inTunnel.refresh(),
  (error) => error.code === "READ_FAILED",
);
inTunnel.dispose();

const withHttp = new core.Perk({
  adapter: http.http({
    request: async () => ({
      identity: session,
      entitlements:
        session.id === null ? {} : { premium: { access: "granted" } },
    }),
    identify: async (id) => {
      session =
        id === null ? { id: null, key: "anonymous-2" } : { id, key: id };
    },
  }),
  schema: { premium: core.entitlement(), exports: core.entitlement() },
});

await withHttp.start({ identity: "user_42" });
assert.equal(withHttp.entitlement("premium").get(), "granted");
assert.equal(withHttp.entitlement("exports").get(), "denied");
assert.equal(withHttp.diagnostics.get().identity.kind, "identified");
await withHttp.identity(null);
assert.equal(withHttp.entitlement("premium").get(), "denied");
withHttp.dispose();

const lumen = new server.PerkServer({
  schema: { premium: core.entitlement(), widgets: core.limit() },
  plans: {
    free: { premium: false, widgets: 1 },
    pro: { premium: true, widgets: 5 },
  },
  store: server.memory(),
  adapters: {
    web: serverMock.createMockAdapter({ plans: { pro: "pro" } }).adapter,
  },
});

const stage = serverMock.createTestPerk(lumen);
const ada = stage.customer("ada");

await ada.buy("pro", { at: "web" });
await ada.subscription.cancel();

const overServer = new core.Perk({
  adapter: http.http({ request: () => ada.snapshot() }),
  schema: { premium: core.entitlement(), widgets: core.limit() },
});

await overServer.start();
assert.equal(overServer.entitlement("premium").get(), "granted");
assert.equal(overServer.limit("widgets").get(), 5);
await stage.advance("40d");
await overServer.refresh();
assert.equal(overServer.entitlement("premium").get(), "denied");
assert.equal(overServer.limit("widgets").get(), 1);
overServer.dispose();
assert.deepEqual(stage.getStory(), ["pro opened", "pro closed"]);

console.log("The packed packages work end to end.");
