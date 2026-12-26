import { PerkServer } from "@priemskiyyy/perk-server";
import { createTestPerk } from "@priemskiyyy/perk-server/mock";
import { expect, test } from "vitest";

import { perk } from "src/perk";
import { createWebShops } from "src/webShops";

const neverAsked = async () => {
  throw new Error("A test asks no shop.");
};

const list = async function* () {};

const adapters = createWebShops({
  apiKey: "made_up",
  webhook: { secrets: ["whsec_bWFkZS11cC1zZWNyZXQtb2YtbHVtZW4="] },
  customers: { idOf: async () => null, ownerOf: async () => null },
  sdks: {
    paddle: {
      subscriptions: { list },
      transactions: { list },
      products: { get: neverAsked },
      customerPortalSessions: { create: neverAsked },
    },
    dodopayments: {
      subscriptions: { list },
      payments: { list, retrieve: neverAsked },
      products: { retrieve: neverAsked },
      customers: { customerPortal: { create: neverAsked } },
    },
    creem: {
      customers: {
        listSubscriptions: neverAsked,
        generateBillingLinks: neverAsked,
      },
      transactions: { search: neverAsked },
      products: { get: neverAsked },
    },
    chargebee: {
      subscription: { list: neverAsked },
      itemPrice: { retrieve: neverAsked },
      portalSession: { create: neverAsked },
    },
  },
});

const { schema, plans, store } = perk.options;

const shops: (keyof typeof adapters)[] = [
  "paddle",
  "lemonsqueezy",
  "dodopayments",
  "creem",
  "chargebee",
];

test.each(shops)("somebody who buys at %s gets the same plan", async (at) => {
  const { customer } = createTestPerk(
    new PerkServer({ schema, plans, store, adapters }),
  );

  await customer("ada").buy("pro", { at });

  expect(await customer("ada").check("filters")).toMatchObject({
    access: "granted",
    from: { plan: "pro", source: at },
  });
});
