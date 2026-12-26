import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import { autumn } from "src/autumn";
import { createBalance, fakeAutumn } from "src/fakeAutumn.fixture";

testEntitlementAdapter({
  name: "autumn",
  identity: "fixed",
  create: () => {
    const { sdk } = fakeAutumn({
      ada: {
        premium: { allowed: true, flag: { expiresAt: 2_000 } },
        messages: { allowed: true, balance: createBalance("messages") },
      },
    });

    return {
      adapter: autumn({ sdk, customer: "ada" }),
      keys: ["premium", "messages", "sso"],
    };
  },
});
