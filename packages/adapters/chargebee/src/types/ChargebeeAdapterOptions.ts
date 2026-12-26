import type { ChargebeeCustomerEntitlementLike } from "src/types/ChargebeeCustomerEntitlementLike";
import type { ChargebeeLike } from "src/types/ChargebeeLike";

/**
 * Options for `chargebee()`: the Chargebee client the server configured, and
 * the customer whose entitlements the Perk reads. The subject is fixed:
 * create one Perk per request.
 *
 * @example
 * ```ts
 * chargebee({ sdk: chargebeeClient, customer: "cust_123" });
 * ```
 */
export type ChargebeeAdapterOptions<
  TSdk extends ChargebeeLike<TCustomerEntitlement>,
  TCustomerEntitlement extends ChargebeeCustomerEntitlementLike,
> = {
  sdk: TSdk & ChargebeeLike<TCustomerEntitlement>;
  customer: string;
};
