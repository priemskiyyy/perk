import type { EntitlementSchema } from "@priemskiyyy/perk";

import { attack } from "src/mock/attack";
import { createStage } from "src/mock/createStage";
import type { Accident } from "src/types/internal/Accident";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { TestPerk } from "src/types/TestPerk";
import type { TestPerkOptions } from "src/types/TestPerkOptions";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * Your server with a mock behind every adapter: your plans, your names, your
 * webhook secrets. No account, no database, and the time moves when you say
 * so.
 *
 * @example
 * ```ts
 * const test = createTestPerk(perk);
 * const ada = test.customer("ada");
 *
 * await ada.buy("premium", { at: "web" });
 * await ada.subscription.cancel();
 * await test.advance("30d");
 *
 * expect(await ada.check("allQuotes")).toMatchObject({
 *   access: "denied",
 *   was: { because: "ended" },
 * });
 * ```
 */
export function createTestPerk<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
>(
  perk: PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
  options?: TestPerkOptions<
    TOwners[number],
    PaidPlan<TPlans>,
    keyof TAdapters & string
  >,
): TestPerk<TSchema, TPlans, TAdapters, TOwners>;

export function createTestPerk(
  perk: LooseServer,
  options: TestPerkOptions = {},
): object {
  const start = (accident: Accident | null) =>
    createStage(perk, { options, accident });

  return {
    ...start(null),
    attack: (plan: Parameters<typeof attack>[1]) => attack(start, plan),
  };
}
