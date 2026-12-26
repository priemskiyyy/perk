import type { PerkDevtoolsOptions } from "src/types/PerkDevtoolsOptions";
import { PerkDevtools } from "src/utils/PerkDevtools";

/**
 * Creates a Svelte attachment that mounts the inspector for `perk` into the
 * element it is attached to, and removes it with the element. Svelte attaches
 * again when an argument changes, so another Perk gets its own inspector.
 * Attachments never run on the server; they need Svelte 5.29 or newer.
 *
 * @example
 * ```svelte
 * <div {@attach createDevtools({ perk })}></div>
 * ```
 */
export const createDevtools =
  (options: PerkDevtoolsOptions) => (element: HTMLElement) => {
    const devtools = new PerkDevtools(options);

    devtools.mount(element);

    return devtools.unmount;
  };
