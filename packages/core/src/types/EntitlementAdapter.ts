import type { AdapterOpenRequest } from "src/types/AdapterOpenRequest";
import type { EntitlementSession } from "src/types/EntitlementSession";

/**
 * Cold description of an entitlement authority. Creating one reads nothing,
 * registers nothing and never configures the provider SDK: `open` runs when
 * Perk starts, over the SDK the application already set up. `name` is for
 * messages only; Perk never branches on it. `limits` says that its
 * records carry a `limit`; without it, a schema with `limit()` does not compile.
 *
 * @example
 * ```ts
 * const backend = createEntitlementAdapter<Api, Response, Grant>({
 *   name: "backend",
 *   open: () => ({
 *     native: api,
 *     read: async ({ signal }) => getAdapterSnapshot(await api.entitlements({ signal })),
 *     dispose: () => {},
 *   }),
 * });
 * ```
 */
export type EntitlementAdapter<
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly name: string;
  readonly limits?: true;
  readonly open: (
    request: AdapterOpenRequest,
  ) => EntitlementSession<TNative, TNativeSnapshot, TNativeEntitlement>;
};
