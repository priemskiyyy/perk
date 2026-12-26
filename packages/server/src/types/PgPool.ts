import type { PgQuery } from "src/types/PgQuery";

/**
 * What the store needs of a `Pool` of pg.
 *
 * @example
 * ```ts
 * const pool: PgPool<PoolClient> = new Pool({ connectionString });
 * ```
 */
export type PgPool<TClient> = PgQuery & {
  connect: {
    (): Promise<TClient>;
    (
      callback: (
        error: Error | undefined,
        client: TClient | undefined,
        release: (isBroken?: boolean) => void,
      ) => void,
    ): void;
  };
};
