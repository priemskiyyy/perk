import { describe, expect, test } from "vitest";

import { chargebee } from "src/adapters/chargebee";
import { creem } from "src/adapters/creem";
import { dodopayments } from "src/adapters/dodopayments";
import { createFakeAdapters, webhook } from "src/adapters/fakeAdapters.fixture";
import { lemonsqueezy } from "src/adapters/lemonsqueezy";
import { paddle } from "src/adapters/paddle";
import { stripe } from "src/adapters/stripe";
import type { ShopCustomers } from "src/types/ShopCustomers";

const now = new Date("2026-06-01");
const plans = { premium: { products: ["prod_1"], once: ["life_1"] } };

const createShops = (customers: ShopCustomers) => {
  const { shops } = createFakeAdapters();

  return {
    shops,
    adapters: {
      stripe: stripe({
        sdk: shops.stripe.client,
        webhook,
        customers,
        plans: { premium: { products: ["prod_1"] } },
      }),
      paddle: paddle({ sdk: shops.paddle.client, webhook, customers, plans }),
      dodopayments: dodopayments({
        sdk: shops.dodopayments.client,
        webhook,
        customers,
        plans,
      }),
      creem: creem({ sdk: shops.creem.client, webhook, customers, plans }),
      lemonsqueezy: lemonsqueezy({
        apiKey: "sk_test",
        webhook,
        customers,
        plans: { premium: { variants: ["101"], once: ["103"] } },
        fetch: shops.lemonsqueezy.client,
      }),
      chargebee: chargebee({
        sdk: shops.chargebee.client,
        webhook: { secrets: ["perk:a long password"] },
        customers,
        plans: { premium: { prices: ["month"] } },
      }),
    },
  };
};

const NAMES = [
  "stripe",
  "paddle",
  "dodopayments",
  "creem",
  "lemonsqueezy",
  "chargebee",
] satisfies (keyof ReturnType<typeof createShops>["adapters"])[];

const NOBODY = [null, undefined, ""];

describe("the customers of a shop", () => {
  test.each(
    NAMES.flatMap((name) =>
      NOBODY.map((id): [typeof name, typeof id] => [name, id]),
    ),
  )(
    "%s is never asked about nobody, because it would tell about everybody: %j",
    async (name, id) => {
      const { shops, adapters } = createShops({
        idOf: async () => id,
        ownerOf: async () => id,
      });

      const { read, manage, toOwner } = adapters[name];

      expect(await read("ada", now)).toEqual([]);
      expect(await manage?.("ada")).toBeNull();
      expect(await toOwner?.(`${name}/1`)).toBeNull();
      expect(shops[name].asked).toBe(0);
    },
  );

  test.each(NAMES)(
    "an owner of yours stays who they are, even with an id like one of %s",
    async (name) => {
      const { toOwner } = createShops({
        idOf: async () => null,
        ownerOf: async () => "somebody else",
      }).adapters[name];

      const ids = ["ada", "1815", "cus_1", "ctm_1", "cust_1", "team:cus_1"];

      expect(await Promise.all(ids.map((id) => toOwner?.(id)))).toEqual(ids);
    },
  );

  test.each(NAMES)("%s tells its own id apart by its name", async (name) => {
    const { toOwner } = createShops({
      idOf: async () => null,
      ownerOf: async (id) => (id === "cus_1" ? "ada" : null),
    }).adapters[name];

    expect(await toOwner?.(`${name}/cus_1`)).toBe("ada");
    expect(await toOwner?.(`${name}/cus_2`)).toBeNull();
  });
});
