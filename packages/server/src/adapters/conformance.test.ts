import { expect, test } from "vitest";

import { createFakeAdapters } from "src/adapters/fakeAdapters.fixture";
import { createMockAdapter } from "src/mock/createMockAdapter";
import { testServerEntitlementAdapter } from "src/testing/testServerEntitlementAdapter";
import type { MockPurchase } from "src/types/MockPurchase";
import type { ShopState } from "src/types/ShopState";

type Name = keyof ReturnType<typeof createFakeAdapters>["shops"];

const WITHOUT: Readonly<Record<Name, readonly ShopState[]>> = {
  revenuecat: [],
  polar: [],
  stripe: [],
  adapty: ["paused"],
  paddle: ["locked"],
  lemonsqueezy: [],
  dodopayments: [],
  creem: [],
  chargebee: [],
};

const testShop = (name: Name) => {
  testServerEntitlementAdapter({
    name,
    without: WITHOUT[name],
    create: () => {
      const { shops, adapters } = createFakeAdapters();
      const shop = shops[name];

      return {
        adapter: adapters[name],
        become: (state, dates) => {
          if (state !== null) {
            shop.lives.set("ada", { state, ...dates });
          }
        },
        goDown: () => {
          shop.isDown = true;
        },
      };
    },
  });
};

testShop("revenuecat");
testShop("polar");
testShop("stripe");
testShop("adapty");
testShop("paddle");
testShop("lemonsqueezy");
testShop("dodopayments");
testShop("creem");
testShop("chargebee");

test.each(["paddle", "dodopayments", "chargebee"] satisfies Name[])(
  "%s takes real money, unless you say that it is their test mode",
  async (name) => {
    const { shops, adapters } = createFakeAdapters();

    shops[name].lives.set("ada", {
      state: "paid",
      start: new Date("2026-05-01"),
      end: new Date("2026-07-01"),
    });

    expect(
      await adapters[name].read("ada", new Date("2026-06-01")),
    ).toMatchObject([{ status: "active", isTest: false }]);
  },
);

const MOCK: Readonly<Record<ShopState, Partial<MockPurchase<"premium">>>> = {
  trial: { by: "trial" },
  paid: {},
  leaving: { isLeaving: true },
  late: { state: "late" },
  locked: { state: "locked" },
  ended: { state: "ended" },
  paused: { state: "paused" },
};

testServerEntitlementAdapter({
  name: "mock",
  create: () => {
    const mock = createMockAdapter({ plans: { premium: "pro" } });

    return {
      adapter: mock.adapter,
      become: (state, dates) => {
        if (state !== null) {
          mock.customers.set("ada", [
            { plan: "premium", ...dates, ...MOCK[state] },
          ]);
        }
      },
      goDown: () => {
        mock.status = "down";
      },
    };
  },
});
