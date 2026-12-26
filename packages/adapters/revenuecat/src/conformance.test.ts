import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeRevenueCat } from "src/fakeRevenueCat.fixture";
import { revenuecat } from "src/revenuecat";

testEntitlementAdapter({
  name: "revenuecat",
  identity: "managed",
  create: () => {
    const fake = fakeRevenueCat();

    fake.grant("conformance-user-a", "premium", {
      isActive: true,
      expirationDateMillis: Date.now() + 60_000,
    });

    return {
      adapter: revenuecat({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitCustomerInfo,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
