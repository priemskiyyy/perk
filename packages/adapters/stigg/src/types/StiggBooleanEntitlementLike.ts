/**
 * The fields of Stigg's `BooleanEntitlement` the adapter reads: whether the
 * customer has access, and whether the answer is a fallback because Stigg
 * could not reach the customer's state. The feature and the denial reason
 * stay on the native record.
 *
 * @example
 * ```ts
 * const answer: StiggBooleanEntitlementLike = { hasAccess: true, isFallback: false };
 * ```
 */
export type StiggBooleanEntitlementLike = {
  readonly hasAccess: boolean;
  readonly isFallback: boolean;
};
