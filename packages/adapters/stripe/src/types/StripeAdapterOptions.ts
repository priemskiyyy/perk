import type { StripeActiveEntitlementLike } from "src/types/StripeActiveEntitlementLike";
import type { StripeLike } from "src/types/StripeLike";

/**
 * Options for `stripe()`: the Stripe client the server created, and the
 * customer whose active entitlements the Perk reads. The subject is fixed:
 * create one Perk per request.
 *
 * @example
 * ```ts
 * stripe({ sdk: stripeClient, customer: "cus_123" });
 * ```
 */
export type StripeAdapterOptions<
  TSdk extends StripeLike<TActiveEntitlement>,
  TActiveEntitlement extends StripeActiveEntitlementLike,
> = {
  sdk: TSdk & StripeLike<TActiveEntitlement>;
  customer: string;
};
