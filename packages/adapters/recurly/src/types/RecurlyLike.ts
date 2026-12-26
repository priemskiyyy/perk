import type { RecurlyEntitlementLike } from "src/types/RecurlyEntitlementLike";

/**
 * The part of the Recurly client the adapter calls: a `recurly.Client`
 * satisfies it, so the package imports no SDK. Only the list of entitlements
 * is reachable: the adapter cannot create, change or charge anything.
 *
 * @example
 * ```ts
 * import recurly from "recurly";
 *
 * const sdk: RecurlyLike = new recurly.Client(RECURLY_API_KEY);
 * ```
 */
export type RecurlyLike<
  TEntitlement extends RecurlyEntitlementLike = RecurlyEntitlementLike,
> = {
  readonly listEntitlements: (account: string) => {
    readonly each: () => AsyncIterable<TEntitlement>;
  };
};
