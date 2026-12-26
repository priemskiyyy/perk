import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";

type EntitlementsUpdatedListener = () => void;

/**
 * The part of Stigg's browser client the adapter calls: the client that
 * `Stigg.initialize()` from `@stigg/js-client-sdk` returns satisfies it, so
 * the package imports no SDK. Checkout, paywall, subscription and credit
 * methods are deliberately absent: the adapter cannot call them.
 *
 * @example
 * ```ts
 * import { Stigg } from "@stigg/js-client-sdk";
 *
 * const sdk: StiggLike = Stigg.initialize({ apiKey: STIGG_CLIENT_API_KEY });
 * ```
 */
export type StiggLike<
  TBooleanEntitlement extends StiggBooleanEntitlementLike =
    StiggBooleanEntitlementLike,
> = {
  readonly isCustomerLoaded: boolean;
  readonly getBooleanEntitlement: (params: {
    featureId: string;
  }) => TBooleanEntitlement;
  readonly setCustomerId: (customerId: string) => Promise<void>;
  readonly clearCustomer: () => void;
  readonly refresh: () => Promise<void>;
  readonly addListener: (
    eventName: "entitlementsUpdated",
    listener: EntitlementsUpdatedListener,
  ) => void;
  readonly removeListener: (
    eventName: "entitlementsUpdated",
    listener: EntitlementsUpdatedListener,
  ) => void;
};
