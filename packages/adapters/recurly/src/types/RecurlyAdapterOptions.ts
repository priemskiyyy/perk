import type { RecurlyEntitlementLike } from "src/types/RecurlyEntitlementLike";
import type { RecurlyLike } from "src/types/RecurlyLike";

/**
 * Options for `recurly()`: the Recurly client the server created, and the
 * account whose entitlements the Perk reads, as Recurly takes it: its id, or
 * `code-` and your own code. The subject is fixed: create one Perk per
 * request.
 *
 * @example
 * ```ts
 * recurly({ sdk: recurlyClient, account: "code-user_42" });
 * ```
 */
export type RecurlyAdapterOptions<
  TSdk extends RecurlyLike<TEntitlement>,
  TEntitlement extends RecurlyEntitlementLike,
> = {
  sdk: TSdk & RecurlyLike<TEntitlement>;
  account: string;
};
