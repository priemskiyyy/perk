import type { PlanValue } from "src/types/PlanValue";

/**
 * A value for every name of a schema. `free` is one of these, so a new
 * entitlement does not compile until somebody decided who has it.
 *
 * @example
 * ```ts
 * const free: PlanValues<typeof schema> = { allQuotes: false, widgets: 1 };
 * ```
 */
export type PlanValues<TSchema> = {
  readonly [TName in keyof TSchema]: PlanValue<TSchema[TName]>;
};
