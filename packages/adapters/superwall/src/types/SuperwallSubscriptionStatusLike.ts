import type { SuperwallEntitlementLike } from "src/types/SuperwallEntitlementLike";

/**
 * Superwall's `SubscriptionStatus`: `UNKNOWN` until Superwall or your
 * purchase controller has decided, `INACTIVE`, or `ACTIVE` with the
 * entitlements it grants.
 *
 * @example
 * ```ts
 * const status: SuperwallSubscriptionStatusLike = await SuperwallExpoModule.getSubscriptionStatus();
 * ```
 */
export type SuperwallSubscriptionStatusLike =
  | { readonly status: "UNKNOWN" }
  | { readonly status: "INACTIVE" }
  | {
      readonly status: "ACTIVE";
      readonly entitlements: readonly SuperwallEntitlementLike[];
    };
