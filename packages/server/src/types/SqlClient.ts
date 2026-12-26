import type { SqlQuery } from "src/types/SqlQuery";

/**
 * What postgres.js and the SQL of Bun have in common.
 *
 * @example
 * ```ts
 * const sql: SqlClient<TransactionSql> = postgres(process.env.DATABASE_URL);
 * ```
 */
export type SqlClient<TTransaction> = SqlQuery & {
  begin: {
    (run: (transaction: TTransaction) => Promise<void>): PromiseLike<unknown>;
    (
      options: string,
      run: (transaction: TTransaction) => Promise<void>,
    ): PromiseLike<unknown>;
  };
};
