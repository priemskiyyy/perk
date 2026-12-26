import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeStigg } from "src/fakeStigg.fixture";
import { stigg } from "src/stigg";

testEntitlementAdapter({
  name: "stigg",
  identity: "managed",
  create: () => {
    const fake = fakeStigg();

    fake.grant("conformance-user-a", "premium");

    return {
      adapter: stigg({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitEntitlementsUpdated,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
