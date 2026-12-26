import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type { Client, Entitlement } from "recurly";
import { expectTypeOf } from "vitest";

import { recurly } from "src/recurly";
import type { RecurlyLike } from "src/types/RecurlyLike";

declare const client: Client;

export const sdk: RecurlyLike<Entitlement> = client;

const adapter = recurly({ sdk: client, account: "code-user_42" });

export const perk = new Perk({ adapter, schema: { premium: entitlement() } });

expectTypeOf(perk.native.get()).toEqualTypeOf<Client | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<Entitlement | null>();

// @ts-expect-error -- Recurly's entitlements carry no amounts.
new Perk({ adapter, schema: { seats: limit() } });

// @ts-expect-error -- an object that is not the Recurly client is refused.
recurly({ sdk: {}, account: "code-user_42" });
