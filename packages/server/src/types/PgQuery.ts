/**
 * How a pool of pg, one of its clients and PGlite take a question.
 *
 * @example
 * ```ts
 * const countRows = async (client: PgQuery) =>
 *   (await client.query("select 1", [])).rows.length;
 * ```
 */
export type PgQuery = {
  query: (
    text: string,
    values: (string | number | null)[],
  ) => Promise<{ rows: object[] }>;
};
