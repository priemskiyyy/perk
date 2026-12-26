import type { PerkEntitlement, PerkStatus } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useEntitlementHandle } from "src/primitives/internal/useEntitlementHandle";
import { useObservableValue } from "src/primitives/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";
import { IDLE_PERK_STATUS } from "src/utils/constants/status";

/**
 * Observes the status behind one entitlement, which every entitlement of its
 * Perk shares, so it changes when a refresh starts or ends. Pass a handle or
 * a registered name. On the server and until the component is mounted it
 * reads `idle`.
 *
 * @example
 * ```ts
 * const status = useEntitlementStatus(perk.entitlement("premium"));
 * const refreshing = () => {
 *   const current = status();
 *
 *   return current.state === "ready" && current.refreshing;
 * };
 * ```
 */
export const useEntitlementStatus = (
  source:
    | PerkEntitlement<unknown>
    | RegisteredKey
    | Accessor<PerkEntitlement<unknown> | RegisteredKey>,
): Accessor<PerkStatus> => {
  const handle = useEntitlementHandle(source);

  return useObservableValue<PerkStatus>(
    () => handle().status,
    IDLE_PERK_STATUS,
  );
};
