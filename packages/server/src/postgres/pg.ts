import { askPg } from "src/postgres/askPg";
import { createPostgresStore } from "src/postgres/createPostgresStore";
import type { AccessStore } from "src/types/AccessStore";
import type { PgClient } from "src/types/PgClient";
import type { PgPool } from "src/types/PgPool";

const handleLostConnection = () => {};

/**
 * Keeps access in the table `access`, with the pool of pg. Give it the same
 * pool as `pg` of `@priemskiyyy/relay-postgres/pg`: both save in one
 * transaction.
 *
 * @example
 * ```ts
 * import { Pool } from "pg";
 *
 * const store = pg({ pool: new Pool({ connectionString }) });
 * ```
 */
export const pg = <TClient extends PgClient>({
  pool,
}: {
  pool: PgPool<TClient>;
}): AccessStore<TClient> =>
  createPostgresStore<TClient>({
    query: (text, values, transaction) =>
      askPg(transaction ?? pool, text, values),
    transaction: async (run) => {
      const client = await pool.connect();

      client.on("error", handleLostConnection);

      try {
        await client.query("begin", []);

        const value = await run(client);

        await client.query("commit", []);
        client.off("error", handleLostConnection);
        client.release();

        return value;
      } catch (error) {
        client.release(true);

        throw error;
      }
    },
  });
