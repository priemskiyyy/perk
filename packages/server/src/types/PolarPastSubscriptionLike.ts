import type { PolarSubscriptionLike } from "src/types/PolarSubscriptionLike";

/**
 * What `polar()` reads of a subscription that runs no more, or whose card was
 * declined. A subscription of `@polar-sh/sdk` fits.
 *
 * @example
 * ```ts
 * const isPaused = ({ paused_at }: PolarPastSubscriptionLike) =>
 *   paused_at !== null;
 * ```
 */
export type PolarPastSubscriptionLike = PolarSubscriptionLike & {
  ended_at: string | null;
  paused_at: string | null;
  resumes_at: string | null;
  past_due_at?: string | null;
};
