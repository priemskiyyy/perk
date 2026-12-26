import type { Webhook } from "src/types/Webhook";

/**
 * What `revenuecat()` is given.
 *
 * @example
 * ```ts
 * const options: RevenueCatOptions<{ premium: string }> = {
 *   apiKey,
 *   webhook: { secrets: [secret] },
 *   plans: { premium: "pro" },
 * };
 * ```
 */
export type RevenueCatOptions<TSold> = {
  /** The secret one, for servers. */
  apiKey: string;
  /**
   * The secret of the HMAC signing, which is off by default: turn it on for
   * your webhook there. The value for the `Authorization` header is another
   * thing.
   */
  webhook: Webhook;
  /** The entitlement that opens each plan. `null` is not sold there. */
  plans: TSold;
  /**
   * Whether people without an account count. To `keep` them, their id has to
   * be the one that your server knows. `ignore` by default.
   */
  anonymous?: "ignore" | "keep";
  fetch?: typeof fetch;
};
