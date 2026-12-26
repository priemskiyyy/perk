import type { EntitlementKey } from "@priemskiyyy/perk";
import { Context, Effect } from "effect";
import { expectTypeOf } from "vitest";

import type { AccessUnknown } from "src/effect/AccessUnknown";
import { effect } from "src/effect/effect";
import type { LimitReached } from "src/effect/LimitReached";
import type { NotIncluded } from "src/effect/NotIncluded";
import { perk } from "src/shop.fixture";
import type { schema } from "src/shop.fixture";

class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}

class SignedOut {
  readonly _tag = "SignedOut";
}

const { need, ask } = effect({
  perk,
  owners: Effect.flatMap(CurrentUser, ({ id }) =>
    id === ""
      ? Effect.fail(new SignedOut())
      : Effect.succeed([{ type: "user", id }]),
  ),
});

const quotes = need("allQuotes");

export const widgets = need("widgets", { used: 3 });
export const owns = ask((mine) => mine.owns("premium"));

expectTypeOf<Effect.Error<typeof quotes>>().toEqualTypeOf<
  NotIncluded | AccessUnknown | SignedOut
>();
expectTypeOf<Effect.Error<typeof widgets>>().toEqualTypeOf<
  NotIncluded | LimitReached | AccessUnknown | SignedOut
>();
expectTypeOf<Effect.Services<typeof owns>>().toEqualTypeOf<CurrentUser>();
expectTypeOf<Effect.Success<typeof widgets>["left"]>().toEqualTypeOf<
  number | "unlimited"
>();

// @ts-expect-error -- an entitlement cannot be reached.
Effect.catchTag(quotes, "LimitReached", () => Effect.void);

export const wrapped = <TFeature extends EntitlementKey<typeof schema>>(
  feature: TFeature,
) => need(feature);

// @ts-expect-error -- a limit needs to know how many there are.
need("widgets");

// @ts-expect-error -- there is nothing to count.
need("allQuotes", { used: 1 });

// @ts-expect-error -- the schema has no "quotes".
need("quotes");

// @ts-expect-error -- nobody provides who asks.
export const failed = Effect.runPromise(quotes);
