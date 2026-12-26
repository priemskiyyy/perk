import type { EntitlementSchema, LimitKey } from "@priemskiyyy/perk";

import type { Answer } from "src/types/Answer";
import type { AnswerOf } from "src/types/AnswerOf";
import type { CountedAnswer } from "src/types/CountedAnswer";
import type { Owns } from "src/types/Owns";
import type { Snapshot } from "src/types/Snapshot";

/**
 * Everything about somebody, as `perk.for()` gives it. With more owners, the
 * first one is the person, and the others lend them their plans.
 *
 * - `check` answers for one name. Give a limit how many they have, and it
 *   says whether one more fits.
 * - `state` answers for everything at once.
 * - `refresh` is `state` after every shop was asked again, for the moment
 *   after a checkout. A "no" that a shop could change which is down now is
 *   `unknown` in this answer.
 * - `owns` is for the moment before a checkout, so nobody pays twice.
 * - `manage` is where the first one cancels or changes the card of a plan of
 *   their own, or `null` when they have none.
 * - `gift` opens a plan that nobody pays for. `until: null` is for ever.
 * - `explain` says why, in words.
 * - `forget` removes what is kept, for when they delete their account. Cancel
 *   at the shop and end their session first: whoever still pays there comes
 *   back with a webhook, and a question of yours keeps the answer again.
 * - `snapshot` is what the app's Perk reads.
 *
 * @example
 * ```ts
 * const ada: Handle<typeof schema, "premium", "web"> = perk.for({ type: "user", id: "ada" });
 *
 * const { access } = await ada.check("allQuotes");
 * ```
 */
export type Handle<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TPlan extends string = string,
  TSource extends string = string,
> = {
  check: {
    <TName extends keyof TSchema & string>(
      name: TName,
    ): Promise<AnswerOf<TSchema[TName], TPlan, TSource>>;
    <TName extends LimitKey<TSchema>>(
      name: TName,
      counted: { used: number },
    ): Promise<CountedAnswer<TPlan, TSource>>;
  };
  state: () => Promise<Answer<TSchema, TPlan, TSource>>;
  refresh: () => Promise<Answer<TSchema, TPlan, TSource>>;
  owns: (plan: TPlan) => Promise<Owns<TPlan, TSource>>;
  manage: () => Promise<{ source: TSource; url: string } | null>;
  gift: {
    give: (plan: TPlan, options: { until: Date | null }) => Promise<void>;
    revoke: (plan: TPlan) => Promise<void>;
  };
  explain: () => Promise<string[]>;
  forget: () => Promise<void>;
  snapshot: (options?: { mode: "normal" | "refresh" }) => Promise<Snapshot>;
};
