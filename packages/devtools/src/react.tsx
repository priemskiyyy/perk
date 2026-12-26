import { useEffect, useRef } from "react";

import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { PerkDevtools as Devtools } from "src/utils/PerkDevtools";

/**
 * Mounts the inspector for `perk` after the first render, and again when
 * `perk` changes. It renders an empty host element, also on the server, and
 * leaves the Perk running when it unmounts. Pass a stable `now`: a new clock
 * mounts a new inspector.
 *
 * @example
 * ```tsx
 * <Application />
 * {import.meta.env.DEV ? <PerkDevtools perk={perk} /> : null}
 * ```
 */
export const PerkDevtools = ({ perk, now, native }: PerkDevtoolsOptions) => {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;

    if (element === null) {
      return;
    }

    const devtools = new Devtools({ perk, now, native });

    devtools.mount(element);

    return devtools.unmount;
  }, [perk, now, native]);

  return <div ref={host} data-perk-devtools="" />;
};
