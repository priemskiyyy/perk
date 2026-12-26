/**
 * A readable snapshot with change notifications. `subscribe` never calls back
 * initially, and a listener receives no payload: it reads the latest value
 * with `get`.
 *
 * @example
 * ```ts
 * const stop = perk.status.subscribe(() => console.log(perk.status.get()));
 * ```
 */
export type ObservableValue<TValue> = {
  get: () => TValue;
  subscribe: (listener: () => void) => () => void;
};
