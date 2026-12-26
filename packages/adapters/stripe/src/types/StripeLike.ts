import type { StripeActiveEntitlementLike } from "src/types/StripeActiveEntitlementLike";

/**
 * The part of the Stripe client the adapter calls: a `Stripe` instance
 * satisfies it, so the package imports no SDK. Only the active entitlements
 * list is reachable, as an auto-paginating iterable: the adapter cannot
 * create, change or charge anything.
 *
 * @example
 * ```ts
 * import Stripe from "stripe";
 *
 * const sdk: StripeLike = new Stripe(STRIPE_SECRET_KEY);
 * ```
 */
export type StripeLike<
  TActiveEntitlement extends StripeActiveEntitlementLike =
    StripeActiveEntitlementLike,
> = {
  readonly entitlements: {
    readonly activeEntitlements: {
      readonly list: (params: {
        customer: string;
        limit: number;
      }) => AsyncIterable<TActiveEntitlement>;
    };
  };
};
