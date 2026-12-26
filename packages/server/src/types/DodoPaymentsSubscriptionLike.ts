/**
 * What `dodopayments()` reads of a subscription.
 *
 * @example
 * ```ts
 * const isOnHold = ({ status }: DodoPaymentsSubscriptionLike) =>
 *   status === "on_hold";
 * ```
 */
export type DodoPaymentsSubscriptionLike = {
  readonly status: string;
  readonly product_id: string;
  readonly created_at: string;
  readonly next_billing_date: string;
  readonly trial_period_days: number;
  readonly cancel_at_next_billing_date: boolean;
  readonly cancelled_at?: string | null;
  readonly paused_at?: string | null;
};
