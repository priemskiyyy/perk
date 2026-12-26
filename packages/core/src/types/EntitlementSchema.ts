import type { EntitlementDefinition } from "src/types/EntitlementDefinition";
import type { LimitDefinition } from "src/types/LimitDefinition";

/**
 * The entitlements and limits an application checks, by the names it uses for
 * them.
 *
 * @example
 * ```ts
 * const schema = {
 *   premium: entitlement(),
 *   exports: entitlement({ key: "pro_exports" }),
 *   widgets: limit(),
 * } satisfies EntitlementSchema;
 * ```
 */
export type EntitlementSchema = Record<
  string,
  EntitlementDefinition | LimitDefinition
>;
