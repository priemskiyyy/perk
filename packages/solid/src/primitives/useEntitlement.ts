import type { EntitlementAccess, PerkEntitlement } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useEntitlementHandle } from "src/primitives/internal/useEntitlementHandle";
import { useObservableValue } from "src/primitives/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";

/**
 * Observes one entitlement's access: `unknown`, `granted` or `denied`. It
 * changes only when that access changes, not when a refresh starts or ends.
 * Pass a handle, which needs no provider, or a name the registered Perk
 * declares, as a value or an accessor. On the server and until the component
 * is mounted it reads `unknown`.
 *
 * @example
 * ```tsx
 * const access = useEntitlement(perk.entitlement("exports"));
 *
 * <Show when={access() === "granted"} fallback={<Upgrade />}>
 *   <ExportButton />
 * </Show>;
 * ```
 */
export const useEntitlement = (
  source:
    | PerkEntitlement<unknown>
    | RegisteredKey
    | Accessor<PerkEntitlement<unknown> | RegisteredKey>,
): Accessor<EntitlementAccess> =>
  useObservableValue<EntitlementAccess>(
    useEntitlementHandle(source),
    "unknown",
  );
