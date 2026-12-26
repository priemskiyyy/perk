import type { PropsWithChildren } from "react";

import { PerkContext } from "src/context/PerkContext";
import type { RegisteredPerk } from "src/types/Register";

export type PerkProviderProps = PropsWithChildren<{
  perk: RegisteredPerk;
}>;

/**
 * Publishes one Perk to the tree below, for the hooks that take an
 * entitlement name, and does nothing else. Mounting it starts nothing and
 * unmounting it disposes nothing, so Strict Mode's double mount opens no
 * second provider session: start the Perk where the application boots.
 *
 * @example
 * ```tsx
 * await perk.start({ identity: user?.id ?? null });
 *
 * <PerkProvider perk={perk}>
 *   <Application />
 * </PerkProvider>
 * ```
 */
export const PerkProvider = ({ perk, children }: PerkProviderProps) => (
  <PerkContext.Provider value={perk}>{children}</PerkContext.Provider>
);
