import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";
import type { StiggNodeLike } from "src/types/StiggNodeLike";

/**
 * Options for `stiggNode()`: the Stigg client the server initialized, and
 * the customer whose entitlements the Perk reads. The subject is fixed:
 * create one Perk per request.
 *
 * @example
 * ```ts
 * stiggNode({ sdk: stiggClient, customer: "customer-123" });
 * ```
 */
export type StiggNodeAdapterOptions<
  TSdk extends StiggNodeLike<TBooleanEntitlement>,
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
> = {
  sdk: TSdk & StiggNodeLike<TBooleanEntitlement>;
  customer: string;
};
