import { assertClient } from "src/postgres/assertClient";
import { createPostgresStore } from "src/postgres/createPostgresStore";
import type { AccessStore } from "src/types/AccessStore";
import type { PrismaDatabase } from "src/types/PrismaDatabase";
import type { PrismaQuery } from "src/types/PrismaQuery";

/**
 * Keeps access in the table `access`, with your Prisma over PostgreSQL. Give
 * it the same client as `prisma` of `@priemskiyyy/relay-postgres/prisma`: both
 * save in one transaction.
 *
 * @example
 * ```ts
 * const store = prisma({ db: new PrismaClient({ adapter }) });
 * ```
 */
export const prisma = <TTransaction extends PrismaQuery>({
  db,
}: {
  db: PrismaDatabase<TTransaction>;
}): AccessStore<TTransaction> =>
  createPostgresStore<TTransaction>({
    query: async (text, values, transaction) => {
      const client = transaction ?? db;

      assertClient(client, "$queryRawUnsafe");

      const rows = await client.$queryRawUnsafe<object[]>(text, ...values);

      return rows.map((row) => ({ ...row }));
    },
    transaction: (run) => db.$transaction(run),
  });
