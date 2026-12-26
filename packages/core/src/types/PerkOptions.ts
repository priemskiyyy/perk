import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { LimitKey } from "src/types/LimitKey";

type LimitSupport<TSchema extends EntitlementSchema> = [
  LimitKey<TSchema>,
] extends [never]
  ? unknown
  : { readonly limits: true };

/**
 * Configuration of a `Perk`. `timeout` bounds each provider call, and each
 * wait for the one before it, in milliseconds, and defaults to 10000. `now` is
 * the clock behind `observedAt` and rechecks, and defaults to `Date.now`.
 *
 * @example
 * ```ts
 * const perk = new Perk({
 *   adapter: revenuecat({ sdk: Purchases }),
 *   schema: { premium: entitlement() },
 * });
 * ```
 */
export type PerkOptions<
  TSchema extends EntitlementSchema,
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
> = {
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement> &
    LimitSupport<TSchema>;
  schema: TSchema;
  timeout?: number;
  now?: () => number;
};
