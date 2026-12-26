/**
 * The fields of Superwall's `Entitlement` the adapter reads and exposes as an
 * entitlement's native record: its id, and the type Superwall gives it.
 *
 * @example
 * ```ts
 * const premium: SuperwallEntitlementLike = { id: "premium", type: "SERVICE_LEVEL" };
 * ```
 */
export type SuperwallEntitlementLike = {
  readonly id: string;
  readonly type: string;
};
