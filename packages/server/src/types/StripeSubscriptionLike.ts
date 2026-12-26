/**
 * What `stripe()` reads of a subscription. A subscription of `stripe` fits.
 *
 * @example
 * ```ts
 * const isLate = ({ status }: StripeSubscriptionLike) => status === "past_due";
 * ```
 */
export type StripeSubscriptionLike = {
  status: string;
  livemode: boolean;
  items: {
    data: {
      price: { product: string | { id: string } };
      current_period_end: number;
    }[];
  };
  start_date: number;
  cancel_at: number | null;
  cancel_at_period_end: boolean;
  cancellation_details?: { reason: string | null } | null;
  ended_at: number | null;
  status_details?: {
    paused: { transitioned_at: number; subscription: { type: string } } | null;
  };
};
