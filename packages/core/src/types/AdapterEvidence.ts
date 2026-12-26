/**
 * What an adapter can prove about one snapshot. Missing knowledge stays
 * `unknown` or `null`: an adapter never claims more than its provider says.
 * `issuedAt` is the provider's own timestamp for the snapshot, which may come
 * from its cache; `revalidatedAt` is set only when a remote revalidation is
 * proven, never because a promise resolved.
 *
 * @example
 * ```ts
 * const evidence: AdapterEvidence = {
 *   source: "unknown",
 *   issuedAt: Date.parse(customerInfo.requestDate),
 *   revalidatedAt: null,
 *   integrity: "unverified",
 * };
 * ```
 */
export type AdapterEvidence = {
  readonly source: "cache" | "network" | "device" | "unknown";
  readonly issuedAt: number | null;
  readonly revalidatedAt: number | null;
  readonly integrity: "verified" | "unverified" | "failed" | "unknown";
};
