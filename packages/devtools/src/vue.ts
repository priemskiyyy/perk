import type { Perk } from "@priemskiyyy/perk";
import { defineComponent, h, onMounted, shallowRef, watchEffect } from "vue";
import type { PropType } from "vue";

import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { PerkDevtools as Devtools } from "src/utils/PerkDevtools";

const perkType: PropType<Perk> = Object;

/**
 * Mounts the inspector for `perk` once the component is mounted, and again
 * when `perk` changes. It renders an empty host element, also on the server,
 * and leaves the Perk running when it unmounts. Keep the Perk out of deep
 * reactivity, with `shallowRef` or `markRaw`: a reactive proxy cannot reach
 * its private fields.
 *
 * @example
 * ```vue
 * <Application />
 * <PerkDevtools v-if="isDevelopment" :perk="perk" />
 * ```
 */
export const PerkDevtools = defineComponent(
  (props: PerkDevtoolsOptions) => {
    const host = shallowRef<HTMLDivElement | null>(null);

    onMounted(() => {
      watchEffect((onCleanup) => {
        const element = host.value;

        if (element === null) {
          return;
        }

        const devtools = new Devtools({
          perk: props.perk,
          now: props.now,
          native: props.native,
        });

        devtools.mount(element);
        onCleanup(devtools.unmount);
      });
    });

    return () => h("div", { ref: host, "data-perk-devtools": "" });
  },
  {
    name: "PerkDevtools",
    props: {
      perk: { type: perkType, required: true },
      now: { type: null, required: false, default: undefined },
      native: { type: Boolean, required: false },
    },
  },
);
