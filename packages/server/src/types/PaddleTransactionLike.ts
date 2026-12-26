/**
 * What `paddle()` reads of a payment, for what is paid once.
 *
 * @example
 * ```ts
 * const isWhole = ({ adjustments }: PaddleTransactionLike) =>
 *   adjustments === null || adjustments.length === 0;
 * ```
 */
export type PaddleTransactionLike = {
  readonly createdAt: string;
  readonly items: readonly {
    readonly price: {
      readonly id: string;
      readonly productId: string;
      readonly billingCycle: object | null;
    } | null;
  }[];
  readonly details: {
    readonly lineItems: readonly {
      readonly id: string;
      readonly priceId: string;
      readonly totals: { readonly total: string } | null;
    }[];
  } | null;
  readonly adjustments:
    | readonly {
        readonly action: string;
        readonly status: string;
        readonly type: string;
        readonly createdAt: string;
        readonly items: readonly {
          readonly itemId: string;
          readonly type: string;
          readonly amount: string | null;
          readonly totals: { readonly total: string } | null;
        }[];
      }[]
    | null;
};
