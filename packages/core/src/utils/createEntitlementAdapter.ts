import type { EntitlementAdapter } from "src/types/EntitlementAdapter";

/**
 * Adds the contract's bookkeeping to a provider mapping: `dispose` runs once,
 * and `invalidate` is silent from the moment disposal starts, so a provider
 * callback that was already queued cannot reach Perk. The mapping only reads,
 * switches subjects and forwards change events. Perk still guards every
 * callback itself: this makes the silence the adapter's own promise too.
 *
 * @example
 * ```ts
 * export const backend = ({ api }: { api: Api }) =>
 *   createEntitlementAdapter<Api, EntitlementsResponse, Grant>({
 *     name: "backend",
 *     open: ({ keys, invalidate }) => {
 *       const stop = api.onEntitlementsChanged(invalidate);
 *
 *       return {
 *         native: api,
 *         read: async ({ signal }) => mapResponse(keys, await api.entitlements({ signal })),
 *         dispose: stop,
 *       };
 *     },
 *   });
 * ```
 */
export function createEntitlementAdapter<
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
>(
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement> & {
    readonly limits: true;
  },
): EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement> & {
  readonly limits: true;
};

export function createEntitlementAdapter<
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
>(
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>,
): EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>;

export function createEntitlementAdapter<
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
>(
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>,
): EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement> {
  return {
    name: adapter.name,
    ...(adapter.limits === undefined ? {} : { limits: adapter.limits }),
    open: ({ keys, invalidate, now }) => {
      let disposed = false;

      const session = adapter.open({
        keys,
        now,
        invalidate: () => {
          if (disposed) {
            return;
          }

          invalidate();
        },
      });

      const { identity } = session;

      return {
        native: session.native,
        read: (request) => session.read(request),
        ...(identity === undefined
          ? {}
          : {
              identity: (target, options) =>
                identity.call(session, target, options),
            }),
        dispose: () => {
          if (disposed) {
            return;
          }

          disposed = true;
          session.dispose();
        },
      };
    },
  };
}
