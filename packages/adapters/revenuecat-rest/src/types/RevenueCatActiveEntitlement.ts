/**
 * One of a customer's active entitlements, as RevenueCat's REST API v2 lists
 * it: the entitlement's id in the project, and when it expires in
 * milliseconds, or `null` for lifetime access.
 *
 * @example
 * ```ts
 * const active: RevenueCatActiveEntitlement = { entitlement_id: "entla1b2c3d4e5", expires_at: 1658399423658 };
 * ```
 */
export type RevenueCatActiveEntitlement = {
  readonly entitlement_id: string;
  readonly expires_at: number | null;
};
