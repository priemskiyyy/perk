/**
 * What went wrong, for an error Perk created. A provider's own error is kept
 * as the `cause`, as it was thrown.
 *
 * - `INVALID_CONFIGURATION`: options that cannot work, an undeclared
 *   entitlement, a hook outside its provider, or `start()` again with a
 *   different identity.
 * - `NOT_STARTED`: `identity()` or `refresh()` before `start()`.
 * - `DISPOSED`: the Perk was disposed, before or while the work ran.
 * - `UNSUPPORTED`: the adapter cannot switch subjects.
 * - `SUPERSEDED`: an identity switch replaced the operation.
 * - `TIMEOUT`: the provider did not answer within the timeout.
 * - `OPEN_FAILED`, `IDENTITY_FAILED`, `READ_FAILED`: the adapter's `open`,
 *   `identity` or `read` threw.
 * - `IDENTITY_MISMATCH`: a read came back for another subject than the one
 *   Perk is bound to, usually because provider identity was changed behind
 *   Perk's back.
 *
 * @example
 * ```ts
 * const code: PerkErrorCode = "IDENTITY_MISMATCH";
 * ```
 */
export type PerkErrorCode =
  | "INVALID_CONFIGURATION"
  | "NOT_STARTED"
  | "DISPOSED"
  | "UNSUPPORTED"
  | "SUPERSEDED"
  | "TIMEOUT"
  | "OPEN_FAILED"
  | "IDENTITY_FAILED"
  | "READ_FAILED"
  | "IDENTITY_MISMATCH";
