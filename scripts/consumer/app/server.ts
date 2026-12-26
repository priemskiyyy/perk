import { entitlement, limit } from "@priemskiyyy/perk";
import { memory, PerkServer } from "@priemskiyyy/perk-server";
import { createMockAdapter } from "@priemskiyyy/perk-server/mock";

export const server = new PerkServer({
  schema: { premium: entitlement(), widgets: limit() },
  plans: {
    free: { premium: false, widgets: 1 },
    pro: { premium: true, widgets: 5 },
  },
  store: memory(),
  adapters: { web: createMockAdapter({ plans: { pro: "pro" } }).adapter },
});
