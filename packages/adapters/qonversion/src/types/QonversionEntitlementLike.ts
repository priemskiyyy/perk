/**
 * The fields of Qonversion's `Entitlement` the adapter reads. Renewal state,
 * grant type, trials and transactions stay on the native record.
 *
 * @example
 * ```ts
 * const premium: QonversionEntitlementLike = { isActive: true, expirationDate: new Date("2026-10-24") };
 * ```
 */
export type QonversionEntitlementLike = {
  readonly isActive: boolean;
  readonly expirationDate?: Date;
};
