export const isKeyOf = <TKey extends string>(
  table: Readonly<Record<TKey, unknown>>,
  value: unknown,
): value is TKey => typeof value === "string" && Object.hasOwn(table, value);
