/**
 * One feature of a session token, and who brings it: the user's own plan, the
 * plan of the active organization, or both.
 *
 * @example
 * ```ts
 * const exports: ClerkFeature = {
 *   slug: "exports",
 *   user: true,
 *   organization: false,
 * };
 * ```
 */
export type ClerkFeature = {
  readonly slug: string;
  readonly user: boolean;
  readonly organization: boolean;
};
