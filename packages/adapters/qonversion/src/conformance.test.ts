import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeQonversion } from "src/fakeQonversion.fixture";
import { qonversion } from "src/qonversion";

testEntitlementAdapter({
  name: "qonversion",
  identity: "managed",
  create: () => {
    const fake = fakeQonversion();

    fake.grant("conformance-user-a", "premium", {
      expirationDate: new Date(Date.now() + 60_000),
    });

    return {
      adapter: qonversion({ sdk: fake.sdk }),
      keys: ["premium", "pro_exports"],
    };
  },
});
