/**
 * What `createPlayground()` is given.
 *
 * @example
 * ```ts
 * const options: PlaygroundOptions = {
 *   webhooks: "http://localhost:8080/perk/webhooks",
 * };
 * ```
 */
export type PlaygroundOptions = {
  /**
   * Where your server takes the webhooks, without the name of the shop. It
   * has to be on this machine. `http://localhost:3000/perk/webhooks` by
   * default.
   */
  webhooks?: string;
  /**
   * What everybody has bought. Your server and whoever plays read the same
   * file. `.perk/shops.json` by default, and it belongs into `.gitignore`.
   */
  file?: string;
  fetch?: typeof fetch;
};
