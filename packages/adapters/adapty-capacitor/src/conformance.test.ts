import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { adaptyCapacitor } from "src/adaptyCapacitor";
import { fakeAdaptyCapacitor } from "src/fakeAdaptyCapacitor.fixture";

testEntitlementAdapter({
  name: "adapty-capacitor",
  identity: "managed",
  create: () => {
    const fake = fakeAdaptyCapacitor();

    fake.grant(fake.state.profileId, "premium", {
      expiresAt: new Date(Date.now() + 60_000),
    });

    return {
      adapter: adaptyCapacitor({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitProfile,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
