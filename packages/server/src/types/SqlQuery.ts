/**
 * How postgres.js and the SQL of Bun take a question, in a transaction, too.
 *
 * @example
 * ```ts
 * const countRows = async (sql: SqlQuery) =>
 *   [...(await sql.unsafe("select 1", []))].length;
 * ```
 */
export type SqlQuery = {
  unsafe: (
    text: string,
    values: (string | number | null)[],
  ) => PromiseLike<Iterable<object>>;
};
