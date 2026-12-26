/**
 * How a client of Prisma takes a question, in a transaction, too.
 *
 * @example
 * ```ts
 * const ping = async (db: PrismaQuery) => db.$queryRawUnsafe("select 1");
 * ```
 */
export type PrismaQuery = {
  $queryRawUnsafe: <TRows>(
    text: string,
    ...values: (string | number | null)[]
  ) => PromiseLike<TRows>;
};
