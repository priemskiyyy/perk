import type { LimitAmount } from "src/types/LimitAmount";
import type { ObservableValue } from "src/types/ObservableValue";
import type { PerkStatus } from "src/types/PerkStatus";

/**
 * The handle for one declared limit: how many the subject may have, read
 * synchronously, whose listeners run only when that amount changes. It is `0`
 * when the provider denies it, and `unknown` whenever an entitlement would
 * be, or when the provider grants it without saying how many. Perk never
 * counts what is used.
 *
 * @example
 * ```ts
 * const widgets = perk.limit("widgets");
 *
 * widgets.get(); // "unknown" | "unlimited" | 5
 * ```
 */
export type PerkLimit<TNativeEntitlement = unknown> = ObservableValue<
  LimitAmount | "unknown"
> & {
  readonly status: ObservableValue<PerkStatus>;
  readonly native: ObservableValue<TNativeEntitlement | null>;
  readonly refresh: () => Promise<void>;
};
