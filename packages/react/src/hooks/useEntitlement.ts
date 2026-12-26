import type { EntitlementAccess, PerkEntitlement } from "@priemskiyyy/perk";

import { useEntitlementHandle } from "src/hooks/internal/useEntitlementHandle";
import { useObservableValue } from "src/hooks/internal/useObservableValue";
import type { RegisteredKey } from "src/types/Register";

const getServerAccess = (): EntitlementAccess => "unknown";

/**
 * Observes one entitlement's access: `unknown`, `granted` or `denied`. It
 * renders again only when that access changes, not when a refresh starts or
 * ends. Pass a handle, which needs no provider, or a name the registered Perk
 * declares. On the server and the hydrating render it reads `unknown`.
 *
 * @example
 * ```tsx
 * const Export = () => {
 *   const access = useEntitlement(perk.entitlement("exports"));
 *
 *   if (access === "unknown") return <Spinner />;
 *   if (access === "denied") return <Upgrade />;
 *   return <ExportButton />;
 * };
 * ```
 */
export const useEntitlement = (
  source: PerkEntitlement<unknown> | RegisteredKey,
): EntitlementAccess =>
  useObservableValue(useEntitlementHandle(source), getServerAccess);
