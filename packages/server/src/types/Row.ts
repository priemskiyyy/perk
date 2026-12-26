/**
 * One row of an answer. The store asks only for texts, which every driver
 * reads in the same way.
 *
 * @example
 * ```ts
 * const row: Row = { owner: "ada" };
 * ```
 */
export type Row = { [column: string]: unknown };
