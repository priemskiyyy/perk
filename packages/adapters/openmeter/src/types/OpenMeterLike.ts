import type { OpenMeterEntitlementLike } from "src/types/OpenMeterEntitlementLike";

/**
 * The part of the OpenMeter client the adapter calls: an `OpenMeter` instance
 * satisfies it, so the package imports no SDK. Only a customer's access is
 * reachable: the adapter cannot ingest, grant or change anything.
 *
 * @example
 * ```ts
 * import { OpenMeter } from "@openmeter/sdk";
 *
 * const sdk: OpenMeterLike = new OpenMeter({ apiKey: OPENMETER_API_KEY });
 * ```
 */
export type OpenMeterLike<
  TEntitlement extends OpenMeterEntitlementLike = OpenMeterEntitlementLike,
> = {
  readonly customers: {
    readonly getAccess: (
      customer: string,
      options: { signal: AbortSignal },
    ) => Promise<
      | {
          readonly entitlements: { readonly [feature: string]: TEntitlement };
        }
      | undefined
    >;
  };
};
