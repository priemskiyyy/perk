import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { WebNeed } from "src/types/WebNeed";

/**
 * What `web()` gives you.
 *
 * @example
 * ```ts
 * const { handle, need }: WebPerk<typeof schema> = web(options);
 * ```
 */
export type WebPerk<TSchema extends EntitlementSchema> = {
  /**
   * `GET …/entitlements` for the app, and `…/webhooks/<name>` for each shop,
   * so none can be forgotten. What stands before that is yours. A shop has no
   * session: put your sign in only in front of `entitlements`.
   */
  handle: (request: Request) => Promise<Response>;
  /** In a handler of yours. It answers with a `Refusal`. */
  need: WebNeed<TSchema>;
};
