import type { ShopCustomers } from "src/types/ShopCustomers";
import type { StripeLike } from "src/types/StripeLike";
import type { Webhook } from "src/types/Webhook";

/**
 * What `stripe()` is given.
 *
 * @example
 * ```ts
 * const options: StripeOptions<{ premium: StripePlan }> = {
 *   sdk: new Stripe(apiKey),
 *   webhook: { secrets: [secret] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["prod_1"] } },
 * };
 * ```
 */
export type StripeOptions<TSold> = {
  sdk: StripeLike;
  webhook: Webhook;
  customers: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
};
