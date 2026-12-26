import type { OverHeld } from "src/types/OverHeld";

/**
 * A plan that somebody had, where they had it, and why it is over.
 *
 * @example
 * ```ts
 * const canReturn = ({ because }: PastPlan) => because === "paused";
 * ```
 */
export type PastPlan<
  TPlan extends string = string,
  TSource extends string = string,
> = { readonly source: TSource } & Omit<OverHeld<TPlan>, "status">;
