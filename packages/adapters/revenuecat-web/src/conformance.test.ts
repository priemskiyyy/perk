import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeRevenueCatWeb } from "src/fakeRevenueCatWeb.fixture";
import { revenuecatWeb } from "src/revenuecatWeb";

testEntitlementAdapter({
  name: "revenuecat-web",
  identity: "managed",
  create: () => {
    const fake = fakeRevenueCatWeb();

    fake.grant("conformance-user-a", "premium", {
      isActive: true,
      expirationDate: new Date(Date.now() + 60_000),
    });

    return {
      adapter: revenuecatWeb({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
    };
  },
});
