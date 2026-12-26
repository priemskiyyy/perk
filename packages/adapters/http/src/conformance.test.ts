import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { fakeBackend } from "src/fakeBackend.fixture";
import { http } from "src/http";

const createBackend = () => {
  const backend = fakeBackend();

  backend.grant("conformance-user-a", "premium", {
    recheckAt: Date.now() + 60_000,
  });

  return backend;
};

testEntitlementAdapter({
  name: "http with fixed credentials",
  identity: "fixed",
  create: () => ({
    adapter: http({ request: createBackend().request }),
    keys: ["premium", "pro_exports"],
  }),
});

testEntitlementAdapter({
  name: "http with identify",
  identity: "managed",
  create: () => {
    const backend = createBackend();

    return {
      adapter: http({ request: backend.request, identify: backend.identify }),
      keys: ["premium", "pro_exports"],
    };
  },
});
