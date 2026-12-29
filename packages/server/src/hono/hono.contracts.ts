import type { EntitlementKey } from "@priemskiyyy/perk";
import type { Context } from "hono";
import type { hc, InferResponseType } from "hono/client";
import { expectTypeOf } from "vitest";

import { hono } from "src/hono/hono";
import { createTestPerk } from "src/mock/createTestPerk";
import { perk } from "src/shop.fixture";
import type { schema } from "src/shop.fixture";
import type { CountedAnswer } from "src/types/CountedAnswer";
import type { Refusal } from "src/types/Refusal";

type Env = { Variables: { user: { id: string } } };

const { perk: server, jobs } = createTestPerk(perk);

const { need, routes } = hono({
  perk: server,
  jobs,
  owners: (context: Context<Env>) => [
    { type: "user", id: context.get("user").id },
  ],
});

export const app = routes
  .get("/quotes", need("allQuotes"), (context) => {
    expectTypeOf(context.get("user")).toEqualTypeOf<{ id: string }>();

    return context.json({ all: true }, 200);
  })
  .post(
    "/widgets",
    need("widgets", { used: (context) => context.get("user").id.length }),
    (context) => context.json({ made: true }, 201),
  );

type Client = ReturnType<typeof hc<typeof app>>;

type Quotes<TStatus extends 200 | 402 | 503> = InferResponseType<
  Client["quotes"]["$get"],
  TStatus
>;

type NewWidget<TStatus extends 201 | 402 | 503> = InferResponseType<
  Client["widgets"]["$post"],
  TStatus
>;

expectTypeOf<Quotes<200>>().toEqualTypeOf<{ all: boolean }>();
expectTypeOf<Quotes<402>["status"]>().toEqualTypeOf<"plan">();
expectTypeOf<Quotes<402>["feature"]>().toEqualTypeOf<"allQuotes">();
expectTypeOf<Quotes<402>["plans"]>().toEqualTypeOf<
  readonly ("premium" | "studio")[]
>();
expectTypeOf<Quotes<503>>().toEqualTypeOf<{
  readonly status: "unknown";
  readonly feature: "allQuotes";
}>();
expectTypeOf<NewWidget<402>["status"]>().toEqualTypeOf<"limit" | "plan">();
expectTypeOf<NewWidget<402>["feature"]>().toEqualTypeOf<"widgets">();
expectTypeOf<NewWidget<503>["feature"]>().toEqualTypeOf<"widgets">();

type Denied = Extract<CountedAnswer, { readonly access: "denied" }>;

// The app hears the words that `check` says on the server.
expectTypeOf<Refusal["status"]>().toEqualTypeOf<
  Denied["because"] | "unknown"
>();

// @ts-expect-error -- a no has a status, and no code.
export type Code = Refusal["code"];

export const wrapped = <TFeature extends EntitlementKey<typeof schema>>(
  feature: TFeature,
) => need(feature);

// @ts-expect-error -- a limit needs to know how many there are.
need("widgets");

// @ts-expect-error -- there is nothing to count.
need("allQuotes", { used: () => 1 });

// @ts-expect-error -- the schema has no "quotes".
need("quotes");

hono({
  perk: server,
  jobs,
  // @ts-expect-error -- nobody asks.
  owners: () => [],
});

hono({
  perk: server,
  jobs,
  // @ts-expect-error -- there are no companies here.
  owners: () => [{ type: "company", id: "1" }],
});
