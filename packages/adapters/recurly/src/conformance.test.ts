import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeRecurly } from "src/fakeRecurly.fixture";
import { recurly } from "src/recurly";

testEntitlementAdapter({
  name: "recurly",
  identity: "fixed",
  create: () => {
    const fake = fakeRecurly();

    fake.grant("code-conformance", "premium");

    return {
      adapter: recurly({ sdk: fake.sdk, account: "code-conformance" }),
      keys: ["premium", "pro_exports"],
    };
  },
});
