import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeRevenueCatCapacitor } from "src/fakeRevenueCatCapacitor.fixture";
import { revenuecatCapacitor } from "src/revenuecatCapacitor";

testEntitlementAdapter({
  name: "revenuecat-capacitor",
  identity: "managed",
  create: () => {
    const fake = fakeRevenueCatCapacitor();

    fake.grant("conformance-user-a", "premium", {
      isActive: true,
      expirationDateMillis: Date.now() + 60_000,
    });

    return {
      adapter: revenuecatCapacitor({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitCustomerInfo,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
