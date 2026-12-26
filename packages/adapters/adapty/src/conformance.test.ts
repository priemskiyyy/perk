import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { adapty } from "src/adapty";
import { fakeAdapty } from "src/fakeAdapty.fixture";

testEntitlementAdapter({
  name: "adapty",
  identity: "managed",
  create: () => {
    const fake = fakeAdapty();

    fake.grant(fake.state.profileId, "premium", {
      expiresAt: new Date(Date.now() + 60_000),
    });

    return {
      adapter: adapty({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitProfile,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
