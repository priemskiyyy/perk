import type { SalableEntitlementLike } from "src/types/SalableEntitlementLike";

/**
 * The part of the Salable client the adapter calls: a `Salable` instance
 * satisfies it, so the package imports no SDK.
 *
 * @example
 * ```ts
 * import { Salable } from "@salable/sdk";
 *
 * const sdk: SalableLike = new Salable(SALABLE_API_KEY);
 * ```
 */
export type SalableLike<
  TEntitlement extends SalableEntitlementLike = SalableEntitlementLike,
> = {
  readonly api: {
    readonly entitlements: {
      readonly check: {
        readonly get: (request: {
          queryParameters: { granteeId: string; owner?: string };
        }) => Promise<
          | {
              readonly data?: {
                readonly entitlements?: readonly TEntitlement[] | null;
              } | null;
            }
          | undefined
        >;
      };
    };
  };
};
