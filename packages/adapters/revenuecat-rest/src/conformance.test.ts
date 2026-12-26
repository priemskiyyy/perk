import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeRevenueCatApi } from "src/fakeRevenueCatApi.fixture";
import { revenuecatRest } from "src/revenuecatRest";

testEntitlementAdapter({
  name: "revenuecat-rest",
  identity: "fixed",
  create: () => {
    const api = fakeRevenueCatApi();

    api.grant("user_42", "premium", Date.now() + 60_000);

    return {
      adapter: revenuecatRest({
        project: { id: api.state.project, key: api.state.key },
        customer: "user_42",
        fetch: api.fetch,
      }),
      keys: ["premium", "pro_exports"],
    };
  },
});
