import type { SchematicContext } from "src/types/SchematicContext";

/**
 * Options for `schematic()`. `apiKey` is a publishable key in an app, and may
 * be a secret one on a server. `context` says who stands behind a user id;
 * `null` is somebody who is not signed in. It has to say the same for the same
 * id, because somebody in another company is another subject.
 *
 * `getContextSignature` signs a context on your server, for an environment
 * that wants it. `watch` runs while Perk is started: call `invalidate` when the
 * answer may have changed, and return how to stop. `fetch` replaces the global
 * one.
 *
 * @example
 * ```ts
 * schematic({
 *   apiKey: SCHEMATIC_PUBLISHABLE_KEY,
 *   context: (id) => ({ user: { id: id ?? visitorId } }),
 *   watch: (invalidate) => pulse.on("foreground", invalidate),
 * });
 * ```
 */
export type SchematicAdapterOptions = {
  apiKey: string;
  context: (id: string | null) => SchematicContext;
  getContextSignature?: (
    context: SchematicContext,
    options: { readonly signal: AbortSignal },
  ) => string | Promise<string>;
  watch?: (invalidate: () => void) => () => void;
  fetch?: typeof globalThis.fetch;
};
