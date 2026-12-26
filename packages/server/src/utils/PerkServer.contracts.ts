import type { LimitAmount } from "@priemskiyyy/perk";
import type { Relay } from "@priemskiyyy/relay";
import { expectTypeOf } from "vitest";

import { createTestPerk } from "src/mock/createTestPerk";
import { customers } from "src/mock/customers";
import { perk, schema } from "src/shop.fixture";
import type { Change } from "src/types/Change";
import type { TAKEN_NAMES } from "src/utils/constants/names";
import { memory } from "src/utils/memory";
import { PerkServer } from "src/utils/PerkServer";

const store = memory();
const free = { allQuotes: false, export: false, widgets: 1 };
const { phone, web } = perk.options.adapters;

export const right = new PerkServer({
  schema,
  store,
  adapters: {},
  plans: {
    free,
    premium: { widgets: 5 },
    studio: { includes: ["premium"], export: true },
  },
});

export const undecided = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- a new limit, and nobody decided who has how many.
  plans: { free: { allQuotes: false, export: false } },
});

export const answeredLimit = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- a limit is no yes or no.
  plans: { free, premium: { widgets: true } },
});

export const countedEntitlement = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- an entitlement has no number.
  plans: { free, premium: { allQuotes: 5 } },
});

export const misspelled = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- the schema has no "widgts".
  plans: { free, premium: { widgts: 5 } },
});

export const missingPlan = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- there is no plan "premum" to include.
  plans: { free, premium: {}, studio: { includes: ["premum"] } },
});

export const included = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- a plan does not include itself.
  plans: { free, premium: { includes: ["premium"] } },
});

export const includesFree = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- everybody has what is free already.
  plans: { free, premium: { includes: ["free"] } },
});

export const withoutFree = new PerkServer({
  schema,
  store,
  adapters: {},
  // @ts-expect-error -- nobody said what is free.
  plans: { premium: { allQuotes: true } },
});

export const unsold = new PerkServer({
  schema,
  store,
  plans: { free, premium: {}, studio: {}, agency: {} },
  // @ts-expect-error -- nobody said how "agency" is sold on the phone.
  adapters: { phone },
});

export const taken = new PerkServer({
  schema,
  store,
  plans: { free, premium: {}, studio: {} },
  // @ts-expect-error -- `perk.jobs.look` is a call already.
  adapters: { look: web },
});

// @ts-expect-error -- only a shop that is there can be exchanged.
perk.with({ adapters: { kiosk: web } });

const ada = perk.for({ type: "user", id: "ada" });

export const readAnswers = async () => {
  const quotes = await ada.check("allQuotes");
  const widgets = await ada.check("widgets");
  const more = await ada.check("widgets", { used: 3 });

  // @ts-expect-error -- the limit is there only when it is granted.
  expectTypeOf(widgets.limit).toBeAny();

  if (quotes.access === "granted") {
    // @ts-expect-error -- an entitlement has no limit.
    expectTypeOf(quotes.limit).toBeAny();
    expectTypeOf(quotes.from?.plan).toEqualTypeOf<
      "premium" | "studio" | undefined
    >();
    expectTypeOf(quotes.from?.source).toEqualTypeOf<
      "phone" | "web" | "gift" | undefined
    >();
  }

  if (quotes.access === "denied") {
    expectTypeOf(quotes.plans).toEqualTypeOf<
      readonly ("premium" | "studio")[]
    >();
  }

  if (widgets.access === "granted") {
    expectTypeOf(widgets.limit).toEqualTypeOf<LimitAmount>();

    // @ts-expect-error -- without a count nobody knows what is left.
    expectTypeOf(widgets.left).toBeAny();
  }

  if (more.access === "granted") {
    expectTypeOf(more.left).toEqualTypeOf<LimitAmount>();
  }

  if (more.access === "denied" && more.because === "limit") {
    expectTypeOf(more.limit).toEqualTypeOf<number>();
  }

  // @ts-expect-error -- the schema has no "quotes".
  await ada.check("quotes");

  // @ts-expect-error -- there is nothing to count.
  await ada.check("allQuotes", { used: 1 });

  // @ts-expect-error -- there is no plan "gold".
  await ada.owns("gold");

  // @ts-expect-error -- free is no plan that somebody can buy.
  await ada.owns("free");

  // @ts-expect-error -- until when? `null` is for ever.
  await ada.gift.give("premium", {});

  const { features, missing } = await ada.state();

  expectTypeOf(features.allQuotes).toEqualTypeOf<typeof quotes>();
  expectTypeOf(features.widgets).toEqualTypeOf<typeof widgets>();
  expectTypeOf(missing).toEqualTypeOf<readonly ("phone" | "web" | "gift")[]>();
};

// @ts-expect-error -- nobody was named.
perk.for();

// @ts-expect-error -- there are no companies here.
perk.for({ type: "company", id: "1" });

// @ts-expect-error -- without `owners` there are only users.
right.for({ type: "team", id: "1" });

export const readChange = (
  change: Change<"user" | "team", "premium" | "studio", "phone" | "web">,
) => {
  if (change.kind === "closed") {
    expectTypeOf(change.was?.because).toEqualTypeOf<
      "ended" | "payment" | "refunded" | "paused" | undefined
    >();

    // @ts-expect-error -- nobody has it any more.
    return change.from;
  }

  return change.from.source;
};

export const test = createTestPerk(perk, {
  changed: async (change) => {
    expectTypeOf(change.plan).toEqualTypeOf<"premium" | "studio">();
  },
});

const bob = test.customer("bob");

export const buy = async () => {
  await bob.buy("premium", { at: "phone" });

  // @ts-expect-error -- studio is not sold on the phone.
  await bob.buy("studio", { at: "phone" });

  // @ts-expect-error -- there is no such shop.
  await bob.buy("premium", { at: "kiosk" });

  await bob.payment.fail({ at: "web", of: "studio" });

  // @ts-expect-error -- nobody bought a plan that is not one.
  await bob.payment.fail({ of: "gold" });

  // @ts-expect-error -- `free` is not bought.
  await bob.subscription.switchTo("studio", { of: "free" });

  await customers.leaving(bob, "studio", "web");

  // @ts-expect-error -- nobody can be in a studio that is not sold there.
  await customers.leaving(bob, "studio", "phone");
};

// @ts-expect-error -- there is no such shop.
test.adapters.paddle.status = "down";

// @ts-expect-error -- the mock sells only what the shop sells.
test.adapters.web.customers.set("ada", [{ plan: "gold" }]);

type Calls = Relay<{ perk: typeof right.jobs }, unknown>["jobs"]["perk"];

expectTypeOf<Exclude<keyof Calls, keyof typeof TAKEN_NAMES>>().toBeNever();
