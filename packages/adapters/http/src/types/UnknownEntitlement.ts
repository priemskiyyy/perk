/**
 * A decision that a remembered answer cannot give any more: its time is over,
 * or the application did not ask for it when the answer was kept.
 *
 * @example
 * ```ts
 * const expired: UnknownEntitlement = { access: "unknown", recheckAt: null };
 * ```
 */
export type UnknownEntitlement = {
  readonly access: "unknown";
  readonly recheckAt: null;
};
