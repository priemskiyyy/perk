import type { AdapterEntitlement } from "src/types/AdapterEntitlement";

/**
 * The provider's decision as Perk keeps it. `overdueSince` is the `recheckAt`
 * that has passed while the provider still has no newer answer, such as an
 * expiry whose renewal is not booked yet.
 */
export type AcceptedEntitlement<TNativeEntitlement> =
  AdapterEntitlement<TNativeEntitlement> & {
    readonly overdueSince: number | null;
  };
