import type { PrismaQuery } from "src/types/PrismaQuery";

/**
 * What the store needs of a client that Prisma has generated, with extensions
 * or without.
 *
 * @example
 * ```ts
 * const db: PrismaDatabase<Prisma.TransactionClient> = new PrismaClient({
 *   adapter,
 * });
 * ```
 */
export type PrismaDatabase<TTransaction> = PrismaQuery & {
  $transaction: <TValue>(
    run: (transaction: TTransaction) => Promise<TValue>,
  ) => Promise<TValue>;
};
