/**
 * What one read asks for. `normal` is the provider's ordinary, cache-friendly
 * read. `refresh` asks for the strongest revalidation the provider offers,
 * which does not have to mean a network request happened. The signal aborts
 * when Perk no longer needs the answer; it does not claim the provider call
 * stopped.
 *
 * @example
 * ```ts
 * const read = async ({ mode }: AdapterReadRequest) => {
 *   if (mode === "refresh") await sdk.invalidateCache();
 *   return mapSnapshot(await sdk.getCustomer());
 * };
 * ```
 */
export type AdapterReadRequest = {
  readonly mode: "normal" | "refresh";
  readonly signal: AbortSignal;
};
