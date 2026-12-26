import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { StripeActiveEntitlementLike } from "src/types/StripeActiveEntitlementLike";
import type { StripeAdapterOptions } from "src/types/StripeAdapterOptions";
import type { StripeLike } from "src/types/StripeLike";
import { PAGE_SIZE } from "src/utils/constants/pagination";

const listActiveEntitlements = async <
  TActiveEntitlement extends StripeActiveEntitlementLike,
>(
  sdk: StripeLike<TActiveEntitlement>,
  customer: string,
  signal: AbortSignal,
) => {
  const activeEntitlements: TActiveEntitlement[] = [];

  for await (const activeEntitlement of sdk.entitlements.activeEntitlements.list(
    { customer, limit: PAGE_SIZE },
  )) {
    if (signal.aborted) {
      throw new PerkError({
        code: "READ_FAILED",
        message: "Perk stopped waiting for this read.",
      });
    }

    activeEntitlements.push(activeEntitlement);
  }

  return activeEntitlements;
};

const getAdapterSnapshot = <
  TActiveEntitlement extends StripeActiveEntitlementLike,
>(
  activeEntitlements: readonly TActiveEntitlement[],
  customer: string,
  revalidatedAt: number,
): AdapterSnapshot<readonly TActiveEntitlement[], TActiveEntitlement> => {
  const byLookupKey = new Map(
    activeEntitlements.map((activeEntitlement) => [
      activeEntitlement.lookup_key,
      activeEntitlement,
    ]),
  );

  return {
    identity: { id: customer, key: customer },
    native: activeEntitlements,
    entitlement: (key) => {
      const activeEntitlement = byLookupKey.get(key);

      return {
        access: activeEntitlement === undefined ? "denied" : "granted",
        native: activeEntitlement ?? null,
        recheckAt: null,
      };
    },
    evidence: {
      source: "network",
      issuedAt: null,
      revalidatedAt,
      integrity: "unknown",
    },
  };
};

/**
 * Stripe Entitlements as Perk's entitlement authority on the server, for one
 * customer, over the Stripe client the server created. An entitlement is
 * granted while the customer's active entitlements list its feature's
 * `lookup_key`. Every read pages through that list from Stripe's API, so the
 * subject is fixed and a Perk serves one request. Nothing that creates,
 * changes or charges is ever called.
 *
 * @example
 * ```ts
 * import Stripe from "stripe";
 *
 * const client = new Stripe(STRIPE_SECRET_KEY);
 *
 * const perk = new Perk({
 *   adapter: stripe({ sdk: client, customer: account.stripeCustomerId }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const stripe = <
  TSdk extends StripeLike<TActiveEntitlement>,
  TActiveEntitlement extends StripeActiveEntitlementLike,
>({
  sdk,
  customer,
}: StripeAdapterOptions<TSdk, TActiveEntitlement>): EntitlementAdapter<
  TSdk,
  readonly TActiveEntitlement[],
  TActiveEntitlement
> =>
  createEntitlementAdapter({
    name: "stripe",
    open: ({ now }) => ({
      native: sdk,
      read: async ({ signal }) =>
        getAdapterSnapshot(
          await listActiveEntitlements(sdk, customer, signal),
          customer,
          now(),
        ),
      dispose: () => {},
    }),
  });
