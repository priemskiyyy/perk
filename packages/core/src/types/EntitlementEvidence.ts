import type { AdapterEvidence } from "src/types/AdapterEvidence";

/**
 * The evidence behind the accepted snapshot, and when Perk accepted it by the
 * local clock. `observedAt` is not a freshness guarantee.
 *
 * @example
 * ```ts
 * const status = perk.status.get();
 *
 * if (status.state === "ready" && status.evidence.revalidatedAt === null) {
 *   console.info("Not remotely revalidated; source:", status.evidence.source);
 * }
 * ```
 */
export type EntitlementEvidence = AdapterEvidence & {
  readonly observedAt: number;
};
