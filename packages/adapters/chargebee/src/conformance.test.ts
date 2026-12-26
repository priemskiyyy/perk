import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { chargebee } from "src/chargebee";
import { fakeChargebee } from "src/fakeChargebee.fixture";

testEntitlementAdapter({
  name: "chargebee",
  identity: "fixed",
  create: () => {
    const fake = fakeChargebee();

    fake.grant("cust_conformance", { feature_id: "premium", is_enabled: true });

    return {
      adapter: chargebee({ sdk: fake.sdk, customer: "cust_conformance" }),
      keys: ["premium", "pro_exports"],
    };
  },
});
