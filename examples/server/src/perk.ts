import { createPolar } from "@polar-sh/sdk/2026-10";
import { PerkServer, polar, revenuecat } from "@priemskiyyy/perk-server";
import { postgres } from "@priemskiyyy/perk-server/postgres";

import { env } from "src/env";
import { jobs } from "src/jobs";
import { schema } from "src/schema";

export const perk = new PerkServer({
  schema,
  plans: {
    free: { filters: false, hdExport: false, albums: 3 },
    pro: { filters: true, albums: 50 },
    studio: { includes: ["pro"], hdExport: true, albums: "unlimited" },
  },
  store: postgres({ store: jobs }),
  owners: ["user", "team"],
  adapters: {
    phone: revenuecat({
      apiKey: env.revenuecat.apiKey,
      webhook: { secrets: [env.revenuecat.secret] },
      plans: { pro: "pro", studio: null },
    }),
    web: polar({
      sdk: createPolar({ accessToken: env.polar.accessToken }),
      webhook: { secrets: [env.polar.secret] },
      plans: {
        pro: { benefit: "ben_pro", products: ["pro_month", "pro_year"] },
        studio: { benefit: "ben_studio", products: ["studio_month"] },
      },
    }),
  },
});
