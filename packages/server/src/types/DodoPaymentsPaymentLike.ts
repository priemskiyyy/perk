/**
 * What `dodopayments()` reads of a payment, for what is paid once.
 *
 * @example
 * ```ts
 * const isWhole = ({ refund_status }: DodoPaymentsPaymentLike) =>
 *   refund_status !== "full";
 * ```
 */
export type DodoPaymentsPaymentLike = {
  readonly payment_id: string;
  readonly created_at: string;
  readonly subscription_ids: readonly string[];
  readonly refund_status?: string | null;
  readonly dispute_status?: string | null;
};
