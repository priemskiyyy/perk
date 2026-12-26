import type { OpenMeterEntitlementLike } from "src/types/OpenMeterEntitlementLike";
import type { OpenMeterLike } from "src/types/OpenMeterLike";

/**
 * Options for `openmeter()`: the OpenMeter client the server created, and the
 * customer the Perk reads, by its id or by your own key. The subject is
 * fixed: create one Perk per request.
 *
 * @example
 * ```ts
 * openmeter({ sdk: openMeterClient, customer: "user_42" });
 * ```
 */
export type OpenMeterAdapterOptions<
  TSdk extends OpenMeterLike<TEntitlement>,
  TEntitlement extends OpenMeterEntitlementLike,
> = {
  sdk: TSdk & OpenMeterLike<TEntitlement>;
  customer: string;
};
