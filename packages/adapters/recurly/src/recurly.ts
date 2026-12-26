import { createEntitlementAdapter, PerkError } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { RecurlyAdapterOptions } from "src/types/RecurlyAdapterOptions";
import type { RecurlyEntitlementLike } from "src/types/RecurlyEntitlementLike";
import type { RecurlyLike } from "src/types/RecurlyLike";

const listEntitlements = async <TEntitlement extends RecurlyEntitlementLike>(
  sdk: RecurlyLike<TEntitlement>,
  account: string,
  signal: AbortSignal,
) => {
  const entitlements: TEntitlement[] = [];

  for await (const entitlement of sdk.listEntitlements(account).each()) {
    if (signal.aborted) {
      throw new PerkError({
        code: "READ_FAILED",
        message: "Perk stopped waiting for this read.",
      });
    }

    entitlements.push(entitlement);
  }

  return entitlements;
};

const getAdapterSnapshot = <TEntitlement extends RecurlyEntitlementLike>(
  entitlements: readonly TEntitlement[],
  account: string,
  revalidatedAt: number,
): AdapterSnapshot<readonly TEntitlement[], TEntitlement> => {
  const byCode = new Map(
    entitlements.map((entitlement) => [
      entitlement.customerPermission?.code,
      entitlement,
    ]),
  );

  return {
    identity: { id: account, key: account },
    native: entitlements,
    entitlement: (key) => {
      const entitlement = byCode.get(key);

      return {
        access: entitlement === undefined ? "denied" : "granted",
        native: entitlement ?? null,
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
 * Recurly's entitlements as Perk's entitlement authority on the server, for
 * one account, over the Recurly client the server created. An entitlement is
 * granted while Recurly lists its customer permission for the account: it
 * does so for subscriptions that are active, or canceled and still paid for.
 * Every read pages through that list from Recurly's API, so the subject is
 * fixed and a Perk serves one request. Nothing that creates, changes or
 * charges is ever called.
 *
 * @example
 * ```ts
 * import Recurly from "recurly";
 *
 * const client = new Recurly.Client(RECURLY_API_KEY);
 *
 * const perk = new Perk({
 *   adapter: recurly({ sdk: client, account: `code-${user.id}` }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const recurly = <
  TSdk extends RecurlyLike<TEntitlement>,
  TEntitlement extends RecurlyEntitlementLike,
>({
  sdk,
  account,
}: RecurlyAdapterOptions<TSdk, TEntitlement>): EntitlementAdapter<
  TSdk,
  readonly TEntitlement[],
  TEntitlement
> =>
  createEntitlementAdapter({
    name: "recurly",
    open: ({ now }) => ({
      native: sdk,
      read: async ({ signal }) =>
        getAdapterSnapshot(
          await listEntitlements(sdk, account, signal),
          account,
          now(),
        ),
      dispose: () => {},
    }),
  });
