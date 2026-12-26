import type { EntitlementAccess, LimitAmount } from "@priemskiyyy/perk";

/**
 * One decision, in the words that `@priemskiyyy/perk-http` reads in the app.
 * `until` is how long an app without internet may believe it.
 *
 * @example
 * ```ts
 * const { access, plan, trouble }: SnapshotEntitlement = record;
 * ```
 */
export type SnapshotEntitlement = {
  readonly access: EntitlementAccess;
  readonly limit: LimitAmount | null;
  readonly recheckAt: number | null;
  readonly until: number | null;
  readonly plan: string | null;
  readonly source: string | null;
  readonly trouble: "payment" | null;
  readonly ends: {
    readonly at: number;
    readonly then: "renews" | "closes";
  } | null;
};
