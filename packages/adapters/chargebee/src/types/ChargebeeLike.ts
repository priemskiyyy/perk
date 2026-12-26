import type { ChargebeeCustomerEntitlementLike } from "src/types/ChargebeeCustomerEntitlementLike";

type CustomerEntitlementPage<TCustomerEntitlement> = {
  readonly list: readonly {
    readonly customer_entitlement: TCustomerEntitlement;
  }[];
  readonly next_offset?: string;
};

/**
 * The part of the Chargebee client the adapter calls: a `Chargebee` instance
 * satisfies it, so the package imports no SDK. Only the customer
 * entitlements list is reachable: the adapter cannot create, change or
 * charge anything.
 *
 * @example
 * ```ts
 * import Chargebee from "chargebee";
 *
 * const sdk: ChargebeeLike = new Chargebee({ site: CHARGEBEE_SITE, apiKey: CHARGEBEE_API_KEY });
 * ```
 */
export type ChargebeeLike<
  TCustomerEntitlement extends ChargebeeCustomerEntitlementLike =
    ChargebeeCustomerEntitlementLike,
> = {
  readonly customerEntitlement: {
    readonly entitlementsForCustomer: (
      customerId: string,
      input: {
        limit: number;
        offset?: string;
        consolidate_entitlements: boolean;
      },
    ) => Promise<CustomerEntitlementPage<TCustomerEntitlement>>;
  };
};
