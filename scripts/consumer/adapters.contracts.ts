import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { adaptyCapacitor } from "@priemskiyyy/perk-adapty-capacitor";
import { autumn } from "@priemskiyyy/perk-autumn";
import { chargebee } from "@priemskiyyy/perk-chargebee";
import { clerk } from "@priemskiyyy/perk-clerk";
import { kinde } from "@priemskiyyy/perk-kinde";
import { openmeter } from "@priemskiyyy/perk-openmeter";
import { qonversion } from "@priemskiyyy/perk-qonversion";
import { recurly } from "@priemskiyyy/perk-recurly";
import { revenuecatCapacitor } from "@priemskiyyy/perk-revenuecat-capacitor";
import { revenuecatRest } from "@priemskiyyy/perk-revenuecat-rest";
import { revenuecatWeb } from "@priemskiyyy/perk-revenuecat-web";
import { salable } from "@priemskiyyy/perk-salable";
import { schematic } from "@priemskiyyy/perk-schematic";
import { stigg } from "@priemskiyyy/perk-stigg";
import { stiggNode } from "@priemskiyyy/perk-stigg-node";
import { stripe } from "@priemskiyyy/perk-stripe";
import { superwall } from "@priemskiyyy/perk-superwall";

declare const capacitorAdapty: Parameters<typeof adaptyCapacitor>[0]["sdk"];
declare const autumnClient: Parameters<typeof autumn>[0]["sdk"];
declare const chargebeeClient: Parameters<typeof chargebee>[0]["sdk"];
declare const clerkSdk: Parameters<typeof clerk>[0]["sdk"];
declare const kindeSdk: Parameters<typeof kinde>[0]["sdk"];
declare const openmeterClient: Parameters<typeof openmeter>[0]["sdk"];
declare const qonversionSdk: Parameters<typeof qonversion>[0]["sdk"];
declare const recurlyClient: Parameters<typeof recurly>[0]["sdk"];
declare const capacitorPurchases: Parameters<
  typeof revenuecatCapacitor
>[0]["sdk"];
declare const webPurchases: Parameters<typeof revenuecatWeb>[0]["sdk"];
declare const salableClient: Parameters<typeof salable>[0]["sdk"];
declare const stiggBrowser: Parameters<typeof stigg>[0]["sdk"];
declare const stiggServer: Parameters<typeof stiggNode>[0]["sdk"];
declare const stripeClient: Parameters<typeof stripe>[0]["sdk"];
declare const superwallModule: Parameters<typeof superwall>[0]["sdk"];

const premiumOnly = { premium: entitlement() };

export const everyAdapter = [
  new Perk({
    adapter: revenuecatWeb({ sdk: webPurchases }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: revenuecatCapacitor({ sdk: capacitorPurchases }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: adaptyCapacitor({ sdk: capacitorAdapty }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: superwall({ sdk: superwallModule }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: qonversion({ sdk: qonversionSdk }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: stripe({ sdk: stripeClient, customer: "cus_123" }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: chargebee({ sdk: chargebeeClient, customer: "customer_1" }),
    schema: premiumOnly,
  }),
  new Perk({ adapter: clerk({ sdk: clerkSdk }), schema: premiumOnly }),
  new Perk({
    adapter: schematic({
      apiKey: "api_1",
      context: (id) => (id === null ? {} : { user: { id } }),
    }),
    schema: { widgets: limit() },
  }),
  new Perk({
    adapter: kinde({ sdk: kindeSdk }),
    schema: { premium: entitlement(), widgets: limit() },
  }),
  new Perk({
    adapter: autumn({ sdk: autumnClient, customer: "customer_1" }),
    schema: { widgets: limit() },
  }),
  new Perk({
    adapter: openmeter({ sdk: openmeterClient, customer: "customer_1" }),
    schema: { widgets: limit() },
  }),
  new Perk({
    adapter: recurly({ sdk: recurlyClient, account: "code-1" }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: salable({ sdk: salableClient, grantee: "user_42" }),
    schema: premiumOnly,
  }),
  new Perk({
    adapter: stiggNode({ sdk: stiggServer, customer: "customer-1" }),
    schema: premiumOnly,
  }),
  new Perk({ adapter: stigg({ sdk: stiggBrowser }), schema: premiumOnly }),
  new Perk({
    adapter: revenuecatRest({
      project: { id: "project", key: "sk_placeholder" },
      customer: "user_42",
    }),
    schema: premiumOnly,
  }),
];
