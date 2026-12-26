import type { Duration } from "@priemskiyyy/relay";

/**
 * How a test customer buys. `every: null` is once and for ever, and every
 * 30 days without it.
 *
 * @example
 * ```ts
 * const options: BuyOptions<"web"> = { at: "web", trial: "7d", every: "365d" };
 * ```
 */
export type BuyOptions<TSource extends string = string> = {
  at: TSource;
  every?: Duration | null;
  trial?: Duration;
  by?: "purchase" | "family";
  isTest?: boolean;
};
