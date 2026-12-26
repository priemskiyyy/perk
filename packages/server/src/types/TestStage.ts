import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Duration } from "@priemskiyyy/relay";
import type { MemoryTransaction } from "@priemskiyyy/relay/testing";

import type { AccessCalls } from "src/types/AccessCalls";
import type { Change } from "src/types/Change";
import type { MockShop } from "src/types/MockShop";
import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { TestCustomer } from "src/types/TestCustomer";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * Your server with a mock behind every adapter, and a time that moves only
 * when you say so.
 *
 * - `customer` is somebody who can do things. A text is the id of your first
 *   kind of owner.
 * - `adapters` are the mock shops, to take one down or to lose its webhooks.
 * - `changes` is all that `changed` heard, and `getStory` says it short.
 * - `troubles` is all that `onTrouble` heard.
 * - `advance` moves the time from one thing that happens to the next, and
 *   renews what renews.
 * - `run` does the work that is due now.
 * - `perk` and `jobs` are the server itself.
 *
 * @example
 * ```ts
 * const act = async ({ customer, advance }: Stage) => {
 *   await customer("ada").buy("premium", { at: "web" });
 *   await advance("40d");
 * };
 * ```
 */
export type TestStage<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
> = {
  readonly perk: PerkServer<
    TSchema,
    TPlans,
    TAdapters,
    TOwners,
    MemoryTransaction
  >;
  readonly jobs: AccessCalls<TOwners[number], keyof TAdapters & string>;
  readonly adapters: {
    readonly [TName in keyof TAdapters]: MockShop<PaidPlan<TPlans>>;
  };
  readonly changes: readonly Change<
    TOwners[number],
    PaidPlan<TPlans>,
    (keyof TAdapters & string) | "gift"
  >[];
  readonly troubles: readonly {
    readonly adapter: keyof TAdapters & string;
    readonly error: unknown;
  }[];
  customer: (
    who: string | Owner<TOwners[number]>,
    ...others: Owner<TOwners[number]>[]
  ) => TestCustomer<TSchema, PaidPlan<TPlans>, TAdapters, TOwners[number]>;
  getStory: () => string[];
  countWebhooks: () => number;
  advance: (time: Duration) => Promise<void>;
  run: () => Promise<void>;
  now: () => Promise<Date>;
};
