type Sells<TAdapter, TPlan extends string> = TAdapter extends {
  plans: infer TSold;
}
  ? TPlan extends keyof TSold
    ? [TSold[TPlan]] extends [null]
      ? false
      : true
    : false
  : false;

/**
 * The shops that sell a plan. One with `null` for it is not among them, so to
 * buy it there does not compile.
 *
 * @example
 * ```ts
 * type Shops = SoldAt<typeof perk.options.adapters, "studio">; // "web"
 * ```
 */
export type SoldAt<TAdapters, TPlan extends string> = {
  [TName in keyof TAdapters]: Sells<TAdapters[TName], TPlan> extends true
    ? TName
    : never;
}[keyof TAdapters] &
  string;
