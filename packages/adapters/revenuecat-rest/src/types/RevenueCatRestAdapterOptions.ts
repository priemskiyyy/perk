/**
 * Options for `revenuecatRest()`: the project, with a secret API v2 key that
 * can read its customers and entitlements, the customer's App User ID, and
 * `fetch`, which defaults to the global one and must reach RevenueCat.
 *
 * @example
 * ```ts
 * revenuecatRest({
 *   project: { id: "proj1ab2c3d4", key: process.env.REVENUECAT_SECRET_KEY },
 *   customer: user.id,
 * });
 * ```
 */
export type RevenueCatRestAdapterOptions = {
  project: { id: string; key: string };
  customer: string;
  fetch?: typeof fetch;
};
