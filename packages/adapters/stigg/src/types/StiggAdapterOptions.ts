import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";
import type { StiggLike } from "src/types/StiggLike";

/**
 * Options for `stigg()`: the Stigg client the application initialized. The
 * adapter never initializes it, and sets customers only through
 * `perk.identity()`.
 *
 * @example
 * ```ts
 * stigg({ sdk: stiggClient });
 * ```
 */
export type StiggAdapterOptions<
  TSdk extends StiggLike<TBooleanEntitlement>,
  TBooleanEntitlement extends StiggBooleanEntitlementLike,
> = {
  sdk: TSdk & StiggLike<TBooleanEntitlement>;
};
