import { createEffect, onCleanup } from "solid-js";
import { isServer } from "solid-js/web";

import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { PerkDevtools as Devtools } from "src/utils/PerkDevtools";

/**
 * Mounts the inspector for `perk` into the host element it renders, and
 * again when `perk` changes. It renders nothing on the server and leaves the
 * Perk running when its owner is cleaned up.
 *
 * @example
 * ```tsx
 * <Application />
 * {import.meta.env.DEV ? <PerkDevtools perk={perk} /> : null}
 * ```
 */
export const PerkDevtools = (props: PerkDevtoolsOptions) => {
  if (isServer) {
    return null;
  }

  const host = document.createElement("div");

  host.dataset["perkDevtools"] = "";

  createEffect(() => {
    const devtools = new Devtools({
      perk: props.perk,
      now: props.now,
      native: props.native,
    });

    devtools.mount(host);
    onCleanup(devtools.unmount);
  });

  return host;
};
