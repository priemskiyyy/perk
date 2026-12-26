import type { PerkStatus } from "@priemskiyyy/perk";

import { getServerStatus } from "src/hooks/internal/getServerStatus";
import { useObservableValue } from "src/hooks/internal/useObservableValue";
import { usePerk } from "src/hooks/usePerk";

/**
 * Observes the provider's Perk: `idle`, `loading`, `ready`, `error` or
 * `disposed`. It observes only, and never starts or refreshes anything. On
 * the server and the hydrating render it reads `idle`.
 *
 * @example
 * ```ts
 * const status = usePerkStatus();
 *
 * if (status.state === "error") console.warn(status.error.code);
 * ```
 */
export const usePerkStatus = (): PerkStatus =>
  useObservableValue(usePerk().status, getServerStatus);
