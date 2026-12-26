import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeStiggNode } from "src/fakeStiggNode.fixture";
import { stiggNode } from "src/stiggNode";

testEntitlementAdapter({
  name: "stigg-node",
  identity: "fixed",
  create: () => {
    const fake = fakeStiggNode();

    fake.grant("customer-conformance", "premium");

    return {
      adapter: stiggNode({ sdk: fake.sdk, customer: "customer-conformance" }),
      keys: ["premium", "pro_exports"],
    };
  },
});
