import { expectTypeOf } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { createEntitlementAdapter } from "src/utils/createEntitlementAdapter";
import { entitlement } from "src/utils/entitlement";
import { limit } from "src/utils/limit";
import { Perk } from "src/utils/Perk";

type Session = { userId: string };

declare const open: Parameters<
  typeof createEntitlementAdapter<Session, null, { plan: string }>
>[0]["open"];

const app = new Perk({
  adapter: createEntitlementAdapter({ name: "app", limits: true, open }),
  schema: { premium: entitlement(), albums: limit() },
});

export const { perk, change } = createTestPerk(app, { albums: 3 });

expectTypeOf(perk).toEqualTypeOf(app);

change({ premium: "granted", albums: "unknown" });

// @ts-expect-error -- nobody declared that name.
change({ premuim: "granted" });

// @ts-expect-error -- a limit has an amount, and no access.
change({ albums: "granted" });

// @ts-expect-error -- an entitlement has an access, and no amount.
change({ premium: 3 });
