import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeStripe } from "src/fakeStripe.fixture";
import { stripe } from "src/stripe";

testEntitlementAdapter({
  name: "stripe",
  identity: "fixed",
  create: () => {
    const fake = fakeStripe();

    fake.grant("cus_conformance", "premium");

    return {
      adapter: stripe({ sdk: fake.sdk, customer: "cus_conformance" }),
      keys: ["premium", "pro_exports"],
    };
  },
});
