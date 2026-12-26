import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementDefinition } from "src/types/EntitlementDefinition";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { LimitAmount } from "src/types/LimitAmount";
import type { LimitDefinition } from "src/types/LimitDefinition";

type DecisionOf<TDefinition extends EntitlementDefinition | LimitDefinition> =
  TDefinition extends LimitDefinition
    ? LimitAmount | "unknown"
    : EntitlementAccess;

/**
 * Who may what in a test, by the names of the schema: an access for each
 * entitlement, and an amount for each limit.
 *
 * @example
 * ```ts
 * const access: TestAccess<typeof schema> = { premium: "granted", albums: 3 };
 * ```
 */
export type TestAccess<TSchema extends EntitlementSchema = EntitlementSchema> =
  { readonly [TKey in keyof TSchema]?: DecisionOf<TSchema[TKey]> | undefined };
