import type { SalableEntitlementLike } from "src/types/SalableEntitlementLike";
import type { SalableLike } from "src/types/SalableLike";

/**
 * Options for `salable()`: the Salable client the server created, and the
 * grantee the Perk reads, by your own id. `owner` asks only for what that
 * owner's subscriptions bring, for somebody who is in the groups of several.
 *
 * @example
 * ```ts
 * salable({ sdk: client, grantee: "user_42", owner: "team_1" });
 * ```
 */
export type SalableAdapterOptions<
  TSdk extends SalableLike<TEntitlement>,
  TEntitlement extends SalableEntitlementLike,
> = {
  sdk: TSdk & SalableLike<TEntitlement>;
  grantee: string;
  owner?: string;
};
