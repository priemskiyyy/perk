import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeKinde } from "src/fakeKinde.fixture";
import { kinde } from "src/kinde";

testEntitlementAdapter({
  name: "kinde",
  identity: "fixed",
  create: () => {
    const { sdk } = fakeKinde({
      org_1: [
        { featureKey: "sso", entitlementLimitMax: null },
        { featureKey: "exports", entitlementLimitMax: 50 },
      ],
    });

    return { adapter: kinde({ sdk }), keys: ["sso", "exports", "audit"] };
  },
});
