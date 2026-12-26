import type { Events, Follow, Sender } from "@priemskiyyy/dock";

import type { Held } from "src/types/Held";

/**
 * A place where people pay. It says whom a webhook is about, and how things
 * are now. It decides nothing.
 *
 * - `sender` reads and checks its webhooks, for Dock. It follows one topic,
 *   `owner`.
 * - `plans` is how each plan is sold there, and `null` when it is not.
 * - `read` answers with all that an owner has or had there. Nobody of that
 *   name is an empty list. Everything else that goes wrong has to throw, or
 *   an outage would lock everybody out.
 * - `toOwner` goes from the id in a webhook to your owner, when these differ,
 *   and gives an id of yours back as it is. `null` is nobody of yours.
 * - `check` compares `plans` with what is really sold there, and says each
 *   thing that is wrong in a sentence, for the command `perk check`.
 * - `manage` is where an owner cancels, or changes the card.
 * - `tell` is a webhook of theirs about an owner, for tests.
 *
 * `testServerEntitlementAdapter` says whether yours keeps all of this.
 *
 * @example
 * ```ts
 * const kiosk: ServerEntitlementAdapter<"premium"> = {
 *   name: "kiosk",
 *   plans: { premium: "gold" },
 *   sender: kioskWebhooks({ secrets, follow: { owner } }),
 *   read: async (owner) => toHeld(await api.member(owner)),
 *   tell: (owner) => ({ type: "member.changed", data: { member: owner } }),
 * };
 * ```
 */
export type ServerEntitlementAdapter<
  TPlan extends string = string,
  TSold extends { readonly [TName in TPlan]: unknown } = {
    readonly [TName in TPlan]: unknown;
  },
> = {
  name: string;
  sender: Sender<Events, { owner: Follow }>;
  plans: TSold;
  read: (owner: string, now: Date) => Promise<readonly Held<TPlan>[]>;
  toOwner?: (id: string) => Promise<string | null>;
  manage?: (owner: string) => Promise<string | null>;
  check?: () => Promise<readonly string[]>;
  tell: (owner: string) => { type: string; data: object };
};
