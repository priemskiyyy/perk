import type { AutumnBalanceLike } from "src/types/AutumnBalanceLike";

/**
 * What the adapter reads of Autumn's answer to `check`: its decision, with
 * the flag of an on/off feature or the balance of a metered one behind it.
 *
 * @example
 * ```ts
 * const answer: AutumnCheckLike = {
 *   allowed: true,
 *   balance: null,
 *   flag: { expiresAt: null },
 * };
 * ```
 */
export type AutumnCheckLike = {
  readonly allowed: boolean;
  readonly balance: AutumnBalanceLike | null;
  readonly flag: { readonly expiresAt: number | null } | null;
};
