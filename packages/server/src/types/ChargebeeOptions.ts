import type { ChargebeeLike } from "src/types/ChargebeeLike";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { Webhook } from "src/types/Webhook";

/**
 * What `chargebee()` is given.
 *
 * @example
 * ```ts
 * const options: ChargebeeOptions<{ premium: ChargebeePlan }> = {
 *   sdk: new Chargebee({ site: "acme", apiKey }),
 *   webhook: { secrets: ["perk:a long password"] },
 *   plans: { premium: { prices: ["pro-USD-Monthly"] } },
 * };
 * ```
 */
export type ChargebeeOptions<TSold> = {
  sdk: ChargebeeLike;
  /** The user and the password of the webhook, as `user:password`. The password alone needs 8 characters or more. */
  webhook: Webhook;
  /**
   * Leave it out when you create each customer there with the id of its owner,
   * which Chargebee lets you choose.
   */
  customers?: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
  /** A site whose name ends with `-test` is another place, with keys of its own. */
  isTest?: boolean;
};
