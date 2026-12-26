import type { Owner } from "src/types/Owner";

/**
 * Who asks: a person, or a person and their teams, who lend them their plans.
 * The first one is the person.
 *
 * @example
 * ```ts
 * const owners: Owners<"user" | "team"> = [
 *   { type: "user", id: "ada" },
 *   { type: "team", id: "1" },
 * ];
 * ```
 */
export type Owners<TType extends string = string> = readonly [
  Owner<TType>,
  ...Owner<TType>[],
];
