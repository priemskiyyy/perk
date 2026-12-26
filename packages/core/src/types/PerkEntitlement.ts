import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { ObservableValue } from "src/types/ObservableValue";
import type { PerkStatus } from "src/types/PerkStatus";

/**
 * The handle for one declared entitlement: its access, read synchronously,
 * whose listeners run only when that access changes. `status` is the Perk's
 * own, shared by every entitlement, and `refresh` is `perk.refresh`. The same
 * handle comes back for a name every time, and getting it reads nothing.
 *
 * @example
 * ```ts
 * const premium = perk.entitlement("premium");
 *
 * premium.get(); // "unknown" | "granted" | "denied"
 * const stop = premium.subscribe(() => render(premium.get()));
 * ```
 */
export type PerkEntitlement<TNativeEntitlement = unknown> =
  ObservableValue<EntitlementAccess> & {
    readonly status: ObservableValue<PerkStatus>;
    readonly native: ObservableValue<TNativeEntitlement | null>;
    readonly refresh: () => Promise<void>;
  };
