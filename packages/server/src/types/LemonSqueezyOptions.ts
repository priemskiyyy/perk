import type { ShopCustomers } from "src/types/ShopCustomers";
import type { Webhook } from "src/types/Webhook";

/**
 * What `lemonsqueezy()` is given.
 *
 * @example
 * ```ts
 * const options: LemonSqueezyOptions<{ premium: LemonSqueezyPlan }> = {
 *   apiKey: env.LEMON_SQUEEZY_API_KEY,
 *   webhook: { secrets: [secret] },
 *   customers: { idOf, ownerOf },
 *   plans: { premium: { variants: ["101"] } },
 * };
 * ```
 */
export type LemonSqueezyOptions<TSold> = {
  apiKey: string;
  webhook: Webhook;
  customers: ShopCustomers;
  /** How each plan is sold there. `null` is not at all. */
  plans: TSold;
  fetch?: typeof globalThis.fetch;
};
