import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { clerk } from "src/clerk";
import { fakeClerk } from "src/fakeClerk.fixture";

testEntitlementAdapter({
  name: "clerk",
  identity: "fixed",
  create: () => {
    const { sdk, emit, listeners } = fakeClerk({
      pla: "u:pro",
      fea: "u:premium",
    });

    return {
      adapter: clerk({ sdk }),
      keys: ["premium", "org:sso"],
      provider: { update: emit, listeners: () => listeners.size },
    };
  },
});
