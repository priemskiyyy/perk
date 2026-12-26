import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeOpenMeter } from "src/fakeOpenMeter.fixture";
import { openmeter } from "src/openmeter";

testEntitlementAdapter({
  name: "openmeter",
  identity: "fixed",
  create: () => {
    const { sdk } = fakeOpenMeter({
      ada: {
        premium: { hasAccess: true },
        exports: { hasAccess: true, totalAvailableGrantAmount: 10 },
      },
    });

    return {
      adapter: openmeter({ sdk, customer: "ada" }),
      keys: ["premium", "exports", "sso"],
    };
  },
});
