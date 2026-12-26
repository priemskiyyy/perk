import type { PaddleLike } from "src/types/PaddleLike";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { Webhook } from "src/types/Webhook";

/**
 * What `paddle()` is given.
 *
 * @example
 * ```ts
 * const options: PaddleOptions<{ premium: ShopPlan }> = {
 *   sdk: new Paddle(apiKey),
 *   webhook: { secrets: [secret] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["pro_month"] } },
 * };
 * ```
 */
export type PaddleOptions<TSold> = {
  sdk: PaddleLike;
  webhook: Webhook;
  customers: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
  /** The sandbox of Paddle is another place, with keys of its own. */
  isTest?: boolean;
};
