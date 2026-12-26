/**
 * A plan that somebody had at a shop, and why it is over. `returns` is when a
 * paused one comes back.
 *
 * @example
 * ```ts
 * const premium: OverHeld = {
 *   plan: "premium",
 *   status: "over",
 *   because: "refunded",
 *   at: new Date("2026-01-20"),
 *   returns: null,
 * };
 * ```
 */
export type OverHeld<TPlan extends string = string> = {
  readonly plan: TPlan;
  readonly status: "over";
  readonly because: "ended" | "payment" | "refunded" | "paused";
  readonly at: Date | null;
  readonly returns: Date | null;
};
