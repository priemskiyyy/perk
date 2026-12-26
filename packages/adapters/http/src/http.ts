import { createEntitlementAdapter } from "@priemskiyyy/perk";
import type { AdapterSnapshot, EntitlementAdapter } from "@priemskiyyy/perk";

import type { HttpAdapterOptions } from "src/types/HttpAdapterOptions";
import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpSnapshot } from "src/types/HttpSnapshot";
import { UNKNOWN_EVIDENCE } from "src/utils/constants/evidence";

const getAdapterSnapshot = <
  TSnapshot extends HttpSnapshot<TEntitlement>,
  TEntitlement extends HttpEntitlement,
>(
  snapshot: TSnapshot,
): AdapterSnapshot<TSnapshot, TEntitlement> => {
  const entitlements = new Map(Object.entries(snapshot.entitlements));

  return {
    identity: snapshot.identity,
    native: snapshot,
    entitlement: (key) => {
      const record = entitlements.get(key);

      if (record === undefined) {
        return { access: "denied", native: null, recheckAt: null };
      }

      return {
        access: record.access,
        native: record,
        recheckAt: record.recheckAt ?? null,
        limit: record.limit ?? null,
      };
    },
    evidence: snapshot.evidence ?? UNKNOWN_EVIDENCE,
  };
};

/**
 * The application's own entitlements endpoint as Perk's entitlement
 * authority. `request` is the application's client call and returns the
 * subject with its decisions; a key it leaves out is denied. With
 * `identify`, `perk.identity()` runs the application's own sign-in change,
 * and the read that follows proves the backend answers for that user.
 * Without it, the request's credentials decide the subject and
 * `perk.identity()` rejects with `UNSUPPORTED`. A thrown `PerkError` keeps
 * its code; any other error fails the read.
 *
 * @example
 * ```ts
 * const perk = new Perk({
 *   adapter: http({
 *     request: async ({ signal }) => parseSnapshot(await (await fetch("/api/entitlements", { signal })).json()),
 *   }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export const http = <
  TSnapshot extends HttpSnapshot<TEntitlement>,
  TEntitlement extends HttpEntitlement,
>({
  request,
  identify,
  watch,
}: HttpAdapterOptions<TSnapshot, TEntitlement>): EntitlementAdapter<
  null,
  TSnapshot,
  TEntitlement
> & { readonly limits: true } =>
  createEntitlementAdapter({
    name: "http",
    limits: true,
    open: ({ keys, invalidate }) => ({
      native: null,
      read: async ({ mode, signal }) =>
        getAdapterSnapshot<TSnapshot, TEntitlement>(
          await request({ keys, mode, signal }),
        ),
      ...(identify === undefined ? {} : { identity: identify }),
      dispose: watch === undefined ? () => {} : watch(() => invalidate()),
    }),
  });
