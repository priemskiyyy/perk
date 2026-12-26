/**
 * Who Schematic decides for: a company, a user or both, by the keys you gave
 * them.
 *
 * @example
 * ```ts
 * const context: SchematicContext = {
 *   company: { id: "team_7" },
 *   user: { id: "user_42" },
 * };
 * ```
 */
export type SchematicContext = {
  readonly company?: Readonly<Record<string, string>>;
  readonly user?: Readonly<Record<string, string>>;
};
