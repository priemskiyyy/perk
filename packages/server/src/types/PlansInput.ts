/**
 * Plans before their names are checked against a schema.
 *
 * @example
 * ```ts
 * const plans = { free: { export: false }, studio: { export: true } } satisfies PlansInput;
 * ```
 */
export type PlansInput = {
  readonly free: object;
  readonly [plan: string]: object;
};
