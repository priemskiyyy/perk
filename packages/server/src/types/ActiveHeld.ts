/**
 * A plan that somebody has at a shop. `ends` is `null` when it is for ever, or
 * when the shop does not say. With `trouble` the card was declined, and the
 * shop still lets them in.
 *
 * @example
 * ```ts
 * const premium: ActiveHeld = {
 *   plan: "premium",
 *   status: "active",
 *   by: "purchase",
 *   ends: { at: new Date("2026-02-01"), then: "renews" },
 *   trouble: null,
 *   since: new Date("2026-01-01"),
 *   isTest: false,
 * };
 * ```
 */
export type ActiveHeld<TPlan extends string = string> = {
  readonly plan: TPlan;
  readonly status: "active";
  readonly by: "purchase" | "trial" | "family" | "gift";
  readonly ends: {
    readonly at: Date;
    readonly then: "renews" | "closes";
  } | null;
  readonly trouble: "payment" | null;
  readonly since: Date | null;
  readonly isTest: boolean;
};
