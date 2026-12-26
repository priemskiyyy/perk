import type { SuperwallLike } from "src/types/SuperwallLike";

/**
 * Options for `superwall()`: the `SuperwallExpoModule`, configured by the
 * application or its `SuperwallProvider`. The adapter never configures it.
 *
 * @example
 * ```ts
 * superwall({ sdk: SuperwallExpoModule });
 * ```
 */
export type SuperwallAdapterOptions<TSdk extends SuperwallLike> = {
  sdk: TSdk;
};
