import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Duration } from "@priemskiyyy/relay";

import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { TestStage } from "src/types/TestStage";

/**
 * What `createTestPerk()` gives: a stage, and `attack`. That does the same
 * again for each webhook, and each time something else goes wrong with it: it
 * gets lost, it comes twice, or the shop is down for 6 hours. Two days later,
 * or `after` another time, `check` has to hold all the same.
 *
 * @example
 * ```ts
 * await createTestPerk(perk).attack({
 *   act: ({ customer }) => customer("ada").buy("premium", { at: "web" }),
 *   check: async ({ customer }) => {
 *     const { access } = await customer("ada").check("allQuotes");
 *
 *     expect(access).toBe("granted");
 *   },
 * });
 * ```
 */
export type TestPerk<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
> = TestStage<TSchema, TPlans, TAdapters, TOwners> & {
  attack: (options: {
    act: (
      stage: TestStage<TSchema, TPlans, TAdapters, TOwners>,
    ) => Promise<unknown>;
    check: (stage: TestStage<TSchema, TPlans, TAdapters, TOwners>) => unknown;
    after?: Duration;
  }) => Promise<{ attacks: number }>;
};
