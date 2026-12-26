/**
 * The fields of an OpenMeter `EntitlementValue` the adapter reads:
 * `hasAccess`, OpenMeter's own decision, and the amount that a metered
 * entitlement was granted. Balance, usage and overage stay on the native
 * record.
 *
 * @example
 * ```ts
 * const exports: OpenMeterEntitlementLike = {
 *   hasAccess: true,
 *   totalAvailableGrantAmount: 100,
 * };
 * ```
 */
export type OpenMeterEntitlementLike = {
  readonly hasAccess: boolean;
  readonly totalAvailableGrantAmount?: number;
};
