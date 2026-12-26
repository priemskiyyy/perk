import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { createMockAdapter, createTestPerk } from "@priemskiyyy/perk/mock";
import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";
import { memory, PerkServer } from "@priemskiyyy/perk-server";
import {
  createMockAdapter as createMockShop,
  createTestPerk as createTestServer,
} from "@priemskiyyy/perk-server/mock";
import { testServerEntitlementAdapter } from "@priemskiyyy/perk-server/testing";
import { expect, test } from "vitest";

const schema = { premium: entitlement(), albums: limit() };

testEntitlementAdapter({
  name: "the packed mock",
  identity: "managed",
  create: () => {
    const { adapter } = createMockAdapter();

    return { adapter, keys: ["premium"] };
  },
});

testServerEntitlementAdapter({
  name: "the packed shop",
  without: ["leaving", "late", "locked", "ended", "paused"],
  create: () => {
    const shop = createMockShop({ plans: { premium: "pro" } });

    return {
      adapter: shop.adapter,
      become: (state, dates) => {
        shop.customers.set(
          "ada",
          state === null
            ? []
            : [
                {
                  plan: "premium",
                  by: state === "trial" ? "trial" : "purchase",
                  ...dates,
                },
              ],
        );
      },
      goDown: () => {
        shop.status = "down";
      },
    };
  },
});

test("the app's own Perk goes into a test", async () => {
  const app = new Perk({ schema, adapter: createMockAdapter().adapter });
  const { perk } = createTestPerk(app, { premium: "granted", albums: 3 });

  await perk.start({ identity: "ada" });

  expect(perk.entitlement("premium").get()).toBe("granted");
  expect(perk.limit("albums").get()).toBe(3);
});

test("a purchase survives whatever happens to its webhooks", async () => {
  const perk = new PerkServer({
    schema,
    plans: {
      free: { premium: false, albums: 3 },
      pro: { premium: true, albums: "unlimited" },
    },
    store: memory(),
    adapters: { web: createMockShop({ plans: { pro: "pro" } }).adapter },
  });

  await createTestServer(perk).attack({
    act: async ({ customer }) => {
      await customer("ada").buy("pro", { at: "web" });
    },
    check: async ({ customer }) => {
      expect(await customer("ada").check("premium")).toMatchObject({
        access: "granted",
      });
    },
  });
});
