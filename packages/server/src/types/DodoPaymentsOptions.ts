import type { DodoPaymentsLike } from "src/types/DodoPaymentsLike";
import type { ShopCustomers } from "src/types/ShopCustomers";
import type { Webhook } from "src/types/Webhook";

/**
 * What `dodopayments()` is given.
 *
 * @example
 * ```ts
 * const options: DodoPaymentsOptions<{ premium: ShopPlan }> = {
 *   sdk: new DodoPayments({ bearerToken }),
 *   webhook: { secrets: [secret] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { products: ["pdt_month"] } },
 * };
 * ```
 */
export type DodoPaymentsOptions<TSold> = {
  sdk: DodoPaymentsLike;
  webhook: Webhook;
  customers: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
  /** Whether `sdk` is one of their test mode, which has keys of its own. */
  isTest?: boolean;
};
