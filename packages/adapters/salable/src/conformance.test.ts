import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeSalable } from "src/fakeSalable.fixture";
import { salable } from "src/salable";

testEntitlementAdapter({
  name: "salable",
  identity: "fixed",
  create: () => {
    const { sdk } = fakeSalable({
      user_42: [
        {
          type: "entitlement",
          value: "premium",
          expiryDate: "2027-01-01T00:00:00.000Z",
        },
      ],
    });

    return {
      adapter: salable({ sdk, grantee: "user_42" }),
      keys: ["premium", "pro_exports"],
    };
  },
});
