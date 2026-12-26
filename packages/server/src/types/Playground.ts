import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { Owner } from "src/types/Owner";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { TestCustomer } from "src/types/TestCustomer";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * What `createPlayground()` gives.
 *
 * - `perk` is your server, and its shops are on this machine. Start your app
 *   with this one.
 * - `customer` is somebody who can do things, with the same words as in a
 *   test. A text is the id of your first kind of owner.
 *
 * @example
 * ```ts
 * const { customer }: Playground = createPlayground(perk);
 *
 * await customer("ada").buy("premium", { at: "web" });
 * ```
 */
export type Playground<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TPlans extends PlansInput = PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>> = ServerAdapters<
    NoInfer<PaidPlan<TPlans>>
  >,
  TOwners extends OwnerTypes = OwnerTypes,
  TTransaction = unknown,
> = {
  readonly perk: PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>;
  customer: (
    who: string | Owner<TOwners[number]>,
    ...others: Owner<TOwners[number]>[]
  ) => TestCustomer<TSchema, PaidPlan<TPlans>, TAdapters, TOwners[number]>;
};
