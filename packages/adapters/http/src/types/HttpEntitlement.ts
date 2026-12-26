import type { EntitlementAccess, LimitAmount } from "@priemskiyyy/perk";

/**
 * The backend's decision for one entitlement. `recheckAt` is when the answer
 * may change by itself, such as an expiry: Perk reads again then, and never
 * revokes on it. `limit` is how many a declared `limit()` allows. `until` is
 * how long an app without internet may believe a granted answer, for
 * `remembered`. Any other field the backend sends stays on the native record.
 *
 * @example
 * ```ts
 * const premium: HttpEntitlement = { access: "granted", recheckAt: Date.parse("2026-10-24") };
 * ```
 */
export type HttpEntitlement = {
  readonly access: EntitlementAccess;
  readonly recheckAt?: number | null | undefined;
  readonly limit?: LimitAmount | null | undefined;
  readonly until?: number | null | undefined;
};
