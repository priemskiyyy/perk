import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { LimitDefinition } from "src/types/LimitDefinition";

/**
 * The application's names for the limits in a schema.
 *
 * @example
 * ```ts
 * type Key = LimitKey<typeof schema>; // "widgets"
 * ```
 */
export type LimitKey<TSchema extends EntitlementSchema> = {
  [TKey in keyof TSchema]: [Extract<TSchema[TKey], LimitDefinition>] extends [
    never,
  ]
    ? never
    : Extract<TKey, string>;
}[keyof TSchema];
