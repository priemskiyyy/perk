/**
 * How a customer at a fake shop stands, for `testServerEntitlementAdapter()`.
 * `late` is a declined card that the shop still lets in, and `locked` is one
 * that it does not.
 *
 * @example
 * ```ts
 * const states: ShopState[] = ["trial", "paid", "leaving"];
 * ```
 */
export type ShopState =
  "trial" | "paid" | "leaving" | "late" | "locked" | "ended" | "paused";
