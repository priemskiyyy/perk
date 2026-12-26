import type { AdapterReadRequest } from "src/types/AdapterReadRequest";
import type { AdapterSnapshot } from "src/types/AdapterSnapshot";

/**
 * One open adapter session. Perk calls one method at a time, never a read
 * while `identity` runs, and nothing after `dispose`.
 *
 * `identity` makes a user id, or `null` for the anonymous subject, the
 * provider's current subject, and must do nothing when it already is:
 * switching to the anonymous subject twice must not create a second one. Once
 * its signal aborts, a switch that has not reached the provider must not
 * start: check `signal.aborted` after every await that comes before the call
 * that changes the subject, and return. React Native's AbortSignal has no
 * `throwIfAborted()`. The read that follows proves which subject the provider
 * is on. Omit `identity`
 * when the adapter cannot choose the subject, such as a request-bound
 * backend: `perk.identity()` then rejects with `UNSUPPORTED`.
 *
 * @example
 * ```ts
 * const session: EntitlementSession<Sdk, Customer, Grant> = {
 *   native: sdk,
 *   read: async () => getAdapterSnapshot(await sdk.getCustomer()),
 *   identity: async (id) => {
 *     if (id === null) await sdk.logOut();
 *     else await sdk.logIn(id);
 *   },
 *   dispose: () => sdk.off("change", invalidate),
 * };
 * ```
 */
export type EntitlementSession<
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly native: TNative;
  readonly read: (
    request: AdapterReadRequest,
  ) =>
    | AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>
    | Promise<AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>>;
  readonly identity?: (
    id: string | null,
    options: { readonly signal: AbortSignal },
  ) => void | Promise<void>;
  readonly dispose: () => void;
};
