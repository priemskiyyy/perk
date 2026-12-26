import type { CreemLike } from "src/types/CreemLike";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { Webhook } from "src/types/Webhook";

/**
 * What `creem()` is given.
 *
 * @example
 * ```ts
 * const options: CreemOptions<{ premium: ShopPlan }> = {
 *   sdk: new Creem({ apiKey }),
 *   webhook: { secrets: [secret] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["prod_month"] } },
 * };
 * ```
 */
export type CreemOptions<TSold> = {
  sdk: CreemLike;
  webhook: Webhook;
  customers: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
};
