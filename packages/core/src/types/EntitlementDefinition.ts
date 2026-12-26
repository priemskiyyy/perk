/**
 * One declared entitlement, as `entitlement()` returns it. `key` is the
 * provider's name for it, when it differs from the name in the schema.
 *
 * @example
 * ```ts
 * const exports: EntitlementDefinition = entitlement({ key: "pro_exports" });
 * ```
 */
export type EntitlementDefinition = {
  readonly kind: "entitlement";
  readonly key?: string;
};
