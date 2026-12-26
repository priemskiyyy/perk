/**
 * The fields of one entry in Salable's answer that the adapter reads. Beside
 * entitlements the answer of an owner lists meters and tokens, and `type` tells
 * them apart.
 *
 * @example
 * ```ts
 * const exports: SalableEntitlementLike = {
 *   type: "entitlement",
 *   value: "exports",
 *   expiryDate: "2027-01-01T00:00:00.000Z",
 * };
 * ```
 */
export type SalableEntitlementLike = {
  readonly type?: string | null;
  readonly value?: string | null;
  readonly expiryDate?: string | null;
};
