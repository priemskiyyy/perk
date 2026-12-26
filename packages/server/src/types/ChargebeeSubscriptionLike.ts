/**
 * What `chargebee()` reads of a subscription.
 *
 * @example
 * ```ts
 * const isLeaving = ({ status }: ChargebeeSubscriptionLike) =>
 *   status === "non_renewing";
 * ```
 */
export type ChargebeeSubscriptionLike = {
  readonly status: string;
  readonly plan_id?: string;
  readonly subscription_items?: readonly { readonly item_price_id: string }[];
  readonly created_at?: number;
  readonly started_at?: number;
  readonly trial_end?: number;
  readonly current_term_end?: number;
  readonly cancelled_at?: number;
  readonly cancel_reason?: string;
  readonly pause_date?: number;
  readonly resume_date?: number;
  readonly auto_collection?: string;
  readonly due_invoices_count?: number;
  readonly due_since?: number;
  readonly net_term_days?: number;
};
