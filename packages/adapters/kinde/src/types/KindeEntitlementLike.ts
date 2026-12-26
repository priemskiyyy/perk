/**
 * The fields of a Kinde entitlement the adapter reads: the feature it opens,
 * and how many units of it. A plan lists one per price, so a feature with
 * several prices comes several times.
 *
 * @example
 * ```ts
 * const exports: KindeEntitlementLike = {
 *   featureKey: "exports",
 *   entitlementLimitMax: 50,
 * };
 * ```
 */
export type KindeEntitlementLike = {
  readonly featureKey: string;
  readonly entitlementLimitMax?: number | null;
};
