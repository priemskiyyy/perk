/**
 * Everybody you will meet, as `customers` makes them.
 *
 * @example
 * ```ts
 * const words = {
 *   "never paid": "Go Premium",
 *   leaving: "Stay with us",
 * } satisfies Partial<Record<CustomerKind, string>>;
 * ```
 */
export type CustomerKind =
  | "never paid"
  | "on a trial"
  | "subscriber"
  | "paid for ever"
  | "in a family"
  | "tester"
  | "leaving"
  | "card declined"
  | "locked out"
  | "money back"
  | "paused";
