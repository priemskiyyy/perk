import type { Clerk, LoadedClerk } from "@clerk/shared/types";
import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import { expectTypeOf } from "vitest";

import { clerk } from "src/clerk";
import type { ClerkClaims } from "src/types/ClerkClaims";
import type { ClerkFeature } from "src/types/ClerkFeature";
import type { ClerkLike } from "src/types/ClerkLike";

declare const client: Clerk;
declare const loaded: LoadedClerk;

export const sdks: ClerkLike[] = [client, loaded];

const adapter = clerk({ sdk: client });

export const perk = new Perk({ adapter, schema: { premium: entitlement() } });

expectTypeOf(perk.native.get()).toEqualTypeOf<Clerk | null>();
expectTypeOf(perk.snapshot.get()).toEqualTypeOf<ClerkClaims | null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<ClerkFeature | null>();

// @ts-expect-error -- the features of a session token carry no amounts.
new Perk({ adapter, schema: { seats: limit() } });

// @ts-expect-error -- an object that is not Clerk is refused.
clerk({ sdk: {} });
