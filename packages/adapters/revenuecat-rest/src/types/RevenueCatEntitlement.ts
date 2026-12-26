/**
 * One of a project's entitlements, as RevenueCat's REST API v2 lists it: its
 * id, which active entitlements refer to, and its lookup key, which Perk
 * keys name.
 *
 * @example
 * ```ts
 * const premium: RevenueCatEntitlement = { id: "entla1b2c3d4e5", lookup_key: "premium" };
 * ```
 */
export type RevenueCatEntitlement = {
  readonly id: string;
  readonly lookup_key: string;
};
