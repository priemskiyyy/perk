import type { ClerkLike } from "src/types/ClerkLike";

/**
 * Options for `clerk()`: the Clerk your application loaded. The session
 * decides whose features they are: create one Perk per user and organization.
 *
 * @example
 * ```ts
 * clerk({ sdk: useClerk() });
 * ```
 */
export type ClerkAdapterOptions<TSdk extends ClerkLike> = {
  sdk: TSdk;
};
