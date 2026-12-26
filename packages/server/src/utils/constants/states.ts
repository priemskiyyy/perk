import type { SubscriptionState } from "src/types/internal/SubscriptionState";

type States<
  TStatus extends string,
  TState = SubscriptionState | null,
> = Readonly<Record<TStatus, TState>>;

export const STRIPE_STATES: States<
  | "active"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "past_due"
  | "paused"
  | "trialing"
  | "unpaid"
> = {
  active: "paid",
  trialing: "trial",
  past_due: "late",
  unpaid: "locked",
  paused: "paused",
  canceled: "ended",
  incomplete: null,
  incomplete_expired: null,
};

export const PADDLE_STATES: States<
  "active" | "canceled" | "past_due" | "paused" | "trialing",
  SubscriptionState
> = {
  active: "paid",
  trialing: "trial",
  past_due: "late",
  paused: "paused",
  canceled: "ended",
};

export const LEMON_SQUEEZY_STATES: States<
  | "active"
  | "cancelled"
  | "expired"
  | "on_trial"
  | "past_due"
  | "paused"
  | "unpaid",
  SubscriptionState
> = {
  active: "paid",
  on_trial: "trial",
  cancelled: "paid",
  past_due: "late",
  unpaid: "locked",
  paused: "paused",
  expired: "ended",
};

export const DODO_PAYMENTS_STATES: States<
  | "active"
  | "cancelled"
  | "expired"
  | "failed"
  | "on_hold"
  | "past_due"
  | "paused"
  | "pending"
> = {
  active: "paid",
  past_due: "late",
  on_hold: "locked",
  paused: "paused",
  cancelled: "ended",
  expired: "ended",
  pending: null,
  failed: null,
};

export const CREEM_STATES: States<
  | "active"
  | "canceled"
  | "expired"
  | "past_due"
  | "paused"
  | "scheduled_cancel"
  | "trialing"
  | "unpaid",
  SubscriptionState
> = {
  active: "paid",
  trialing: "trial",
  scheduled_cancel: "paid",
  past_due: "late",
  unpaid: "locked",
  expired: "locked",
  paused: "paused",
  canceled: "ended",
};

export const CREEM_PAYMENTS: States<
  | "canceled"
  | "chargeback"
  | "chargedBack"
  | "declined"
  | "paid"
  | "partialRefund"
  | "pending"
  | "refunded"
  | "uncollectible"
  | "void"
> = {
  paid: "paid",
  partialRefund: "paid",
  refunded: "refunded",
  chargedBack: "refunded",
  chargeback: "refunded",
  pending: null,
  declined: null,
  uncollectible: null,
  canceled: null,
  void: null,
};

export const LEMON_SQUEEZY_ORDERS: States<
  "failed" | "fraudulent" | "paid" | "partial_refund" | "pending" | "refunded"
> = {
  paid: "paid",
  partial_refund: "paid",
  refunded: "refunded",
  fraudulent: "refunded",
  pending: null,
  failed: null,
};

export const CHARGEBEE_STATES: States<
  | "active"
  | "cancelled"
  | "future"
  | "in_trial"
  | "non_renewing"
  | "paused"
  | "transferred"
> = {
  active: "paid",
  in_trial: "trial",
  non_renewing: "paid",
  paused: "paused",
  cancelled: "ended",
  transferred: "ended",
  future: null,
};
