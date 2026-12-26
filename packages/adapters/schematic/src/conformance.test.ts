import { testEntitlementAdapter } from "@priemskiyyy/perk/testing";

import {
  API_KEY,
  createCheck,
  fakeSchematicApi,
} from "src/fakeSchematicApi.fixture";
import { schematic } from "src/schematic";

testEntitlementAdapter({
  name: "schematic",
  identity: "managed",
  create: () => {
    const { fetch, watch, push, listeners } = fakeSchematicApi({
      "conformance-user-a": [
        createCheck("premium"),
        createCheck("exports", {
          feature_allocation: 10,
          feature_usage_reset_at: "2027-01-01T00:00:00Z",
        }),
      ],
    });

    return {
      adapter: schematic({
        apiKey: API_KEY,
        context: (id) => ({ user: { id: id ?? "visitor" } }),
        watch,
        fetch,
      }),
      keys: ["premium", "exports", "sso"],
      provider: { update: push, listeners: () => listeners.size },
    };
  },
});
