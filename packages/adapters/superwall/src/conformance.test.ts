import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeSuperwall } from "src/fakeSuperwall.fixture";
import { superwall } from "src/superwall";

testEntitlementAdapter({
  name: "superwall",
  identity: "managed",
  create: () => {
    const fake = fakeSuperwall({
      status: {
        status: "ACTIVE",
        entitlements: [{ id: "premium", type: "SERVICE_LEVEL" }],
      },
    });

    return {
      adapter: superwall({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
      provider: {
        update: fake.emitStatusChange,
        listeners: () => fake.listeners.size,
      },
    };
  },
});
