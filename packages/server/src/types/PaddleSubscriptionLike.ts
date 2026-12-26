/**
 * What `paddle()` reads of a subscription.
 *
 * @example
 * ```ts
 * const isPaused = ({ status }: PaddleSubscriptionLike) => status === "paused";
 * ```
 */
export type PaddleSubscriptionLike = {
  readonly status: string;
  readonly createdAt: string;
  readonly startedAt: string | null;
  readonly nextBilledAt: string | null;
  readonly pausedAt: string | null;
  readonly canceledAt: string | null;
  readonly currentBillingPeriod: { readonly endsAt: string } | null;
  readonly scheduledChange: {
    readonly action: string;
    readonly effectiveAt: string;
  } | null;
  readonly items: readonly {
    readonly price: { readonly productId: string };
  }[];
};
