import { computed, defineComponent, provide } from "vue";
import type { PropType } from "vue";

import type { RegisteredPerk } from "src/types/Register";
import { PERK_CONTEXT } from "src/utils/constants/perkContext";

export type PerkProviderProps = { perk: RegisteredPerk };

const perkType: PropType<RegisteredPerk> = Object;

/**
 * Publishes one Perk to the components below, for the composables that take
 * an entitlement name, and does nothing else. Mounting it starts nothing and
 * unmounting it disposes nothing: start the Perk where the application boots.
 * A new `perk` re-points every composable below.
 *
 * @example
 * ```vue
 * <PerkProvider :perk="perk">
 *   <Application />
 * </PerkProvider>
 * ```
 */
export const PerkProvider = defineComponent(
  (props: PerkProviderProps, { slots }) => {
    provide(
      PERK_CONTEXT,
      computed(() => props.perk),
    );

    return () => slots.default?.();
  },
  {
    name: "PerkProvider",
    props: { perk: { type: perkType, required: true } },
  },
);
