import type { QonversionEntitlementLike } from "src/types/QonversionEntitlementLike";
import type { QonversionLike } from "src/types/QonversionLike";

/**
 * Options for `qonversion()`: the shared instance of the Qonversion SDK the
 * application already initialized. The adapter never initializes it.
 *
 * @example
 * ```ts
 * qonversion({ sdk: Qonversion.getSharedInstance() });
 * ```
 */
export type QonversionAdapterOptions<
  TSdk extends QonversionLike<TEntitlement>,
  TEntitlement extends QonversionEntitlementLike,
> = {
  sdk: TSdk & QonversionLike<TEntitlement>;
};
