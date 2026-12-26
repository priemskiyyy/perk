import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { LimitAmount } from "src/types/LimitAmount";

/**
 * The provider's decision for one entitlement. `native` is the provider's own
 * record for it, active or not. `recheckAt` is when the answer may change by
 * itself, such as an expiry: Perk reads again then, and never revokes on it. `limit` is how many
 * a granted record allows, from an adapter that declares `limits`.
 *
 * @example
 * ```ts
 * const premium: AdapterEntitlement<EntitlementInfo> = {
 *   access: "granted",
 *   native: info,
 *   recheckAt: info.expirationDateMillis,
 * };
 * ```
 */
export type AdapterEntitlement<TNativeEntitlement = unknown> = {
  readonly access: EntitlementAccess;
  readonly native: TNativeEntitlement | null;
  readonly recheckAt: number | null;
  readonly limit?: LimitAmount | null;
};
