import type { MockProvider } from "src/mock/createMockAdapter";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { TestAccess } from "src/types/TestAccess";
import type { Perk } from "src/utils/Perk";

/**
 * What `createTestPerk()` gives: a Perk of the same type as yours, `change` to
 * let the provider decide something else while the app is open, and the
 * `provider` itself, to switch its subject or to set when an answer ends.
 *
 * @example
 * ```ts
 * const { perk, change }: TestPerk<typeof schema> = createTestPerk(app);
 * ```
 */
export type TestPerk<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  perk: Perk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>;
  change: (access: TestAccess<TSchema>) => void;
  provider: MockProvider;
};
