/**
 * What `polar()` reads of a subscription that runs. A subscription of
 * `@polar-sh/sdk` fits.
 *
 * @example
 * ```ts
 * const isLeaving = ({ cancel_at_period_end }: PolarSubscriptionLike) =>
 *   cancel_at_period_end;
 * ```
 */
export type PolarSubscriptionLike = {
  status: string;
  product_id: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  started_at: string | null;
  ends_at: string | null;
};
