import type { Webhook } from "src/types/Webhook";

/**
 * What `adapty()` is given.
 *
 * @example
 * ```ts
 * const options: AdaptyOptions<{ premium: string }> = {
 *   apiKey,
 *   webhook: { secrets: [secret] },
 *   plans: { premium: "premium" },
 * };
 * ```
 */
export type AdaptyOptions<TSold> = {
  /** The secret one, for servers. */
  apiKey: string;
  /** What you enter there as the value of the `Authorization` header. */
  webhook: Webhook;
  /** The access level that opens each plan. `null` is not sold there. */
  plans: TSold;
  fetch?: typeof fetch;
};
