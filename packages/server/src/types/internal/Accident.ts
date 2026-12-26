export type Accident = {
  readonly kind:
    | "the webhook gets lost"
    | "the webhook comes twice"
    | "the shop is down for 6 hours";
  readonly at: number;
};
