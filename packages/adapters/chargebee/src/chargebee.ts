import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { ChargebeeAdapterOptions } from "src/types/ChargebeeAdapterOptions";
import type { ChargebeeCustomerEntitlementLike } from "src/types/ChargebeeCustomerEntitlementLike";
import type { ChargebeeLike } from "src/types/ChargebeeLike";
import { PAGE_SIZE } from "src/utils/constants/pagination";

const listCustomerEntitlements = async <
  TCustomerEntitlement extends ChargebeeCustomerEntitlementLike,
>(
  sdk: ChargebeeLike<TCustomerEntitlement>,
  customer: string,
  signal: AbortSignal,
) => {
  const customerEntitlements: TCustomerEntitlement[] = [];

  let offset: string | undefined;

  do {
    if (signal.aborted) {
      throw new PerkError({
        code: "READ_FAILED",
        message: "Perk stopped waiting for this read.",
      });
    }

    const page = await sdk.customerEntitlement.entitlementsForCustomer(
      customer,
      {
        limit: PAGE_SIZE,
        consolidate_entitlements: true,
        ...(offset === undefined ? {} : { offset }),
      },
    );

    customerEntitlements.push(
      ...page.list.map(({ customer_entitlement }) => customer_entitlement),
    );
    offset = page.next_offset;
  } while (offset !== undefined);

  return customerEntitlements;
};

const getAdapterSnapshot = <
  TCustomerEntitlement extends ChargebeeCustomerEntitlementLike,
>(
  customerEntitlements: readonly TCustomerEntitlement[],
  customer: string,
  revalidatedAt: number,
): AdapterSnapshot<readonly TCustomerEntitlement[], TCustomerEntitlement> => {
  const byFeature = new Map(
    customerEntitlements.flatMap((customerEntitlement) =>
      customerEntitlement.feature_id === undefined
        ? []
        : [[customerEntitlement.feature_id, customerEntitlement]],
    ),
  );

  return {
    identity: { id: customer, key: customer },
    native: customerEntitlements,
    entitlement: (key) => {
      const customerEntitlement = byFeature.get(key);

      return {
        access: customerEntitlement?.is_enabled === true ? "granted" : "denied",
        native: customerEntitlement ?? null,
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
 * Chargebee's entitlements as Perk's entitlement authority on the server,
 * for one customer, over the Chargebee client the server configured. A
 * feature is granted while Chargebee's consolidated view of the customer's
 * entitlements enables it. Every read pages through that view from
 * Chargebee's API, so the subject is fixed and a Perk serves one request.
 * Nothing that creates, changes or charges is ever called.
 *
 * @example
 * ```ts
 * import Chargebee from "chargebee";
 *
 * const client = new Chargebee({ site: CHARGEBEE_SITE, apiKey: CHARGEBEE_API_KEY });
 *
 * const perk = new Perk({
 *   adapter: chargebee({ sdk: client, customer: account.chargebeeCustomerId }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const chargebee = <
  TSdk extends ChargebeeLike<TCustomerEntitlement>,
  TCustomerEntitlement extends ChargebeeCustomerEntitlementLike,
>({
  sdk,
  customer,
}: ChargebeeAdapterOptions<TSdk, TCustomerEntitlement>): EntitlementAdapter<
  TSdk,
  readonly TCustomerEntitlement[],
  TCustomerEntitlement
> =>
  createEntitlementAdapter({
    name: "chargebee",
    open: ({ now }) => ({
      native: sdk,
      read: async ({ signal }) =>
        getAdapterSnapshot(
          await listCustomerEntitlements(sdk, customer, signal),
          customer,
          now(),
        ),
      dispose: () => {},
    }),
  });
