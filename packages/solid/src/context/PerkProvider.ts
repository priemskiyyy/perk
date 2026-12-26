import { createComponent, createMemo } from "solid-js";
import type { ParentProps } from "solid-js";

import { PerkContext } from "src/context/PerkContext";
import type { RegisteredPerk } from "src/types/Register";

export type PerkProviderProps = ParentProps<{ perk: RegisteredPerk }>;

/**
 * Publishes one Perk to the components below, for the primitives that take
 * an entitlement name, and does nothing else. Mounting it starts nothing and
 * cleaning it up disposes nothing: start the Perk where the application
 * boots. A new `perk` re-points every primitive below.
 *
 * @example
 * ```tsx
 * <PerkProvider perk={perk}>
 *   <Application />
 * </PerkProvider>
 * ```
 */
export const PerkProvider = (props: PerkProviderProps) =>
  createComponent(PerkContext.Provider, {
    value: createMemo(() => props.perk),
    get children() {
      return props.children;
    },
  });
