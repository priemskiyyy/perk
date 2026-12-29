import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { AccessStore } from "src/types/AccessStore";
import type { FreeAdapterNames } from "src/types/FreeAdapterNames";
import type { ServerSettings } from "src/types/internal/ServerSettings";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { PlansOf } from "src/types/PlansOf";
import type { ServerAdapters } from "src/types/ServerAdapters";

/**
 * Configuration of a `PerkServer`.
 *
 * - `schema` is the one that the app gives to `new Perk({ schema })`.
 * - `adapters` are the shops where people pay. The names are yours.
 * - `owners` are the kinds of owners, and `["user"]` without it.
 * - `lateRenewal` is how long somebody stays in when a renewal is late. A day,
 *   if you do not say otherwise.
 * - `testPurchases` says whether a purchase with test money opens a plan. It
 *   does, because Apple's reviewers pay like that.
 * - `onTrouble` hears of a shop that did not answer for about an hour. It is
 *   asked again every hour, and nobody is locked out by that. Without it, the
 *   trouble goes to `console.error`.
 * - `now` is the clock, in milliseconds.
 *
 * @example
 * ```ts
 * const perk = new PerkServer({
 *   schema,
 *   plans: { free: { allQuotes: false }, premium: { allQuotes: true } },
 *   store: postgres({ store: jobs }),
 *   adapters: { web: polar({ sdk, webhook, plans: { premium } }) },
 * });
 * ```
 */
export type PerkServerOptions<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
> = ServerSettings<keyof TAdapters & string> & {
  schema: TSchema;
  plans: TPlans extends PlansOf<TSchema, TPlans>
    ? TPlans
    : PlansOf<TSchema, TPlans>;
  store: AccessStore<TTransaction>;
  adapters: TAdapters & FreeAdapterNames<TAdapters>;
  owners?: TOwners;
};
