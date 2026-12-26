/**
 * The kinds of owners a server knows. The first one is written as its id
 * alone, so ids at your shops stay as they are.
 *
 * @example
 * ```ts
 * const owners: OwnerTypes = ["user", "team"];
 * ```
 */
export type OwnerTypes = readonly [string, ...string[]];
