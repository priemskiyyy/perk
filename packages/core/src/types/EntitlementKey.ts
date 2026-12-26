import type { EntitlementDefinition } from "src/types/EntitlementDefinition";
import type { EntitlementSchema } from "src/types/EntitlementSchema";

/**
 * The application's names for the entitlements in a schema.
 *
 * @example
 * ```ts
 * type Key = EntitlementKey<typeof schema>; // "premium" | "exports"
 * ```
 */
export type EntitlementKey<TSchema extends EntitlementSchema> = {
  [TKey in keyof TSchema]: [
    Extract<TSchema[TKey], EntitlementDefinition>,
  ] extends [never]
    ? never
    : Extract<TKey, string>;
}[keyof TSchema];
