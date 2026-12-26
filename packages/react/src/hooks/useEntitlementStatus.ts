import type { PerkEntitlement, PerkStatus } from "@priemskiyyy/perk";

import { getServerStatus } from "src/hooks/internal/getServerStatus";
import { useEntitlementHandle } from "src/hooks/internal/useEntitlementHandle";
import { useObservableValue } from "src/hooks/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";

/**
 * Observes the status behind one entitlement, which every entitlement of its
 * Perk shares, so it renders again when a refresh starts or ends. Pass a
 * handle or a registered name. On the server and the hydrating render it
 * reads `idle`.
 *
 * @example
 * ```ts
 * const status = useEntitlementStatus(perk.entitlement("premium"));
 * const refreshing = status.state === "ready" && status.refreshing;
 * ```
 */
export const useEntitlementStatus = (
  source: PerkEntitlement<unknown> | RegisteredKey,
): PerkStatus =>
  useObservableValue(useEntitlementHandle(source).status, getServerStatus);
