import type { EntitlementKey, EntitlementSchema } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import type { schema } from "src/shop.fixture";
import type { WebNeed } from "src/types/WebNeed";
import { web } from "src/web/web";

const { perk: server, jobs } = createTestPerk(perk);

const { handle, need } = web({
  perk: server,
  jobs,
  owners: () => [{ type: "user", id: "ada" }],
});

export const handler: (request: Request) => Promise<Response> = handle;

const request = new Request("http://localhost/");

expectTypeOf(
  need(request, "allQuotes"),
).resolves.toEqualTypeOf<Response | null>();

export const counted = need(request, "widgets", { used: 1 });

// @ts-expect-error -- a limit needs to know how many there are.
export const uncounted = need(request, "widgets");

// @ts-expect-error -- there is nothing to count.
export const countless = need(request, "allQuotes", { used: 1 });

// @ts-expect-error -- the schema has no "quotes".
export const nameless = need(request, "quotes");

declare const either: "allQuotes" | "widgets";

// @ts-expect-error -- it could be a limit, and nobody counts.
export const undecided = need(request, either);

export const wrapped = <TFeature extends EntitlementKey<typeof schema>>(
  feature: TFeature,
) => need(request, feature);

// @ts-expect-error -- it could be an entitlement, and has no count.
export const miscounted = need(request, either, { used: 1 });

declare const anySchema: WebNeed<EntitlementSchema>;

export const untyped = [
  anySchema(request, "allQuotes"),
  anySchema(request, "widgets", { used: 1 }),
];

export const signedOut = web({ perk: server, jobs, owners: async () => null });

web({
  perk: server,
  jobs,
  // @ts-expect-error -- nobody is `null`, and not an empty list.
  owners: () => [],
});

web({
  perk: server,
  jobs,
  // @ts-expect-error -- there are no companies here.
  owners: () => [{ type: "company", id: "1" }],
});
