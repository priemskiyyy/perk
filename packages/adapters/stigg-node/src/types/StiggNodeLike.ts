import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";

/**
 * The part of Stigg's Node client the adapter calls: a `Stigg` instance from
 * `@stigg/node-server-sdk` satisfies it, so the package imports no SDK. Only
 * the boolean entitlement read is reachable: the adapter cannot provision,
 * change or report anything.
 *
 * @example
 * ```ts
 * import { Stigg } from "@stigg/node-server-sdk";
 *
 * const sdk: StiggNodeLike = Stigg.initialize({ apiKey: STIGG_SERVER_API_KEY });
 * ```
 */
export type StiggNodeLike<
  TBooleanEntitlement extends StiggBooleanEntitlementLike =
    StiggBooleanEntitlementLike,
> = {
  readonly getBooleanEntitlement: (params: {
    customerId: string;
    featureId: string;
  }) => Promise<TBooleanEntitlement>;
};
