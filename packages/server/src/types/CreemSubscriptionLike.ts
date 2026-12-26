/**
 * What `creem()` reads of a subscription.
 *
 * @example
 * ```ts
 * const isLeaving = ({ status }: CreemSubscriptionLike) =>
 *   status === "scheduled_cancel";
 * ```
 */
export type CreemSubscriptionLike = {
  readonly status: string;
  readonly mode: string;
  readonly product: string | { readonly id: string };
  readonly items?:
    readonly { readonly productId?: string | undefined }[] | undefined;
  readonly createdAt: Date;
  readonly canceledAt?: Date | null | undefined;
  readonly currentPeriodEndDate?: Date | undefined;
};
