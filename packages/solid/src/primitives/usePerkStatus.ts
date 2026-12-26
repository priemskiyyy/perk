import type { PerkStatus } from "@priemskiyyy/perk";
import type { Accessor } from "solid-js";

import { useObservableValue } from "src/primitives/internal/useObservableValue";
import { usePerk } from "src/primitives/usePerk";
import { IDLE_PERK_STATUS } from "src/utils/constants/status";

/**
 * Observes the provider's Perk: `idle`, `loading`, `ready`, `error` or
 * `disposed`. It observes only, and never starts or refreshes anything. On
 * the server and until the component is mounted it reads `idle`.
 *
 * @example
 * ```ts
 * const status = usePerkStatus();
 * const failed = () => status().state === "error";
 * ```
 */
export const usePerkStatus = (): Accessor<PerkStatus> => {
  const perk = usePerk();

  return useObservableValue<PerkStatus>(() => perk().status, IDLE_PERK_STATUS);
};
