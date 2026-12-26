import type { Perk } from "@priemskiyyy/perk";

/**
 * What the inspector watches. `now` is the timeline's clock and defaults to
 * `Date.now`. `native: true` adds a tab with the provider's raw snapshot, such
 * as RevenueCat's `CustomerInfo`; it is off by default because diagnostics
 * are safe to show and log, and a provider payload can hold user ids and
 * purchase details.
 *
 * @example
 * ```ts
 * const options: PerkDevtoolsOptions = { perk, native: import.meta.env.DEV };
 * ```
 */
export type PerkDevtoolsOptions = {
  perk: Perk;
  now?: (() => number) | undefined;
  native?: boolean | undefined;
};
