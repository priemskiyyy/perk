/**
 * The field of a Recurly `Entitlement` the adapter reads: the `code` of its
 * customer permission, which is the entitlement's key in Perk's schema. What
 * granted it stays on the native record.
 *
 * @example
 * ```ts
 * const entitlement: RecurlyEntitlementLike = {
 *   customerPermission: { code: "premium" },
 * };
 * ```
 */
export type RecurlyEntitlementLike = {
  readonly customerPermission?: { readonly code?: string | null } | null;
};
