/**
 * What `creem()` reads of a payment, for what is paid once.
 *
 * @example
 * ```ts
 * const isWhole = ({ status }: CreemTransactionLike) => status === "paid";
 * ```
 */
export type CreemTransactionLike = {
  readonly status: string;
  readonly mode: string;
  readonly type: string;
  readonly createdAt: number;
};
