/**
 * The secrets that a shop signs its webhooks with, the newest first. An old
 * one counts until you take it out.
 *
 * @example
 * ```ts
 * const webhook: Webhook = { secrets: [env.POLAR_WEBHOOK_SECRET] };
 * ```
 */
export type Webhook = { secrets: string[] };
