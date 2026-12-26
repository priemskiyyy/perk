export function shareTransaction<TTransaction>(
  transaction: unknown,
): TTransaction;

export function shareTransaction(transaction: unknown): unknown {
  return transaction;
}
