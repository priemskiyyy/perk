/**
 * How a purchase at a mock shop stands. `late` is a declined card that the
 * shop still lets in, and `locked` is one that it does not.
 *
 * @example
 * ```ts
 * const state: MockState = "late";
 * ```
 */
export type MockState =
  "paid" | "late" | "locked" | "ended" | "refunded" | "paused";
