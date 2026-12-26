/**
 * One declared limit, as `limit()` returns it. `key` is the provider's name
 * for it, when it differs from the name in the schema.
 *
 * @example
 * ```ts
 * const widgets: LimitDefinition = limit({ key: "max_widgets" });
 * ```
 */
export type LimitDefinition = {
  readonly kind: "limit";
  readonly key?: string;
};
