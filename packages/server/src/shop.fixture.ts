import { entitlement, limit } from "@priemskiyyy/perk";

import { createMockAdapter } from "src/mock/createMockAdapter";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

export const schema = {
  allQuotes: entitlement(),
  export: entitlement(),
  widgets: limit(),
};

export const perk = new PerkServer({
  schema,
  plans: {
    free: { allQuotes: false, export: false, widgets: 1 },
    premium: { allQuotes: true, widgets: 5 },
    studio: { includes: ["premium"], export: true, widgets: "unlimited" },
  },
  store: memory(),
  owners: ["user", "team"],
  adapters: {
    phone: createMockAdapter({ plans: { premium: "pro", studio: null } })
      .adapter,
    web: createMockAdapter({ plans: { premium: "month", studio: "studio" } })
      .adapter,
  },
});
