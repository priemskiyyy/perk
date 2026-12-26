import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { AccessCalls } from "src/types/AccessCalls";
import type { Owners } from "src/types/Owners";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * What `web()` is given.
 *
 * @example
 * ```ts
 * const { handle, need } = web({
 *   perk,
 *   jobs: relay.jobs.perk,
 *   owners: async (request) => {
 *     const session = await getSession(request);
 *
 *     return session === null ? null : [{ type: "user", id: session.userId }];
 *   },
 * });
 * ```
 */
export type WebPerkOptions<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
> = {
  perk: Pick<
    PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
    "for" | "options"
  >;
  /** The calls of its jobs: `relay.jobs.perk`. */
  jobs: AccessCalls<TOwners[number], keyof TAdapters & string>;
  /**
   * Who asks. Take it from the session, and never from what they sent. `null`
   * is nobody, and gets a 401.
   */
  owners: (
    request: Request,
  ) => Owners<TOwners[number]> | null | Promise<Owners<TOwners[number]> | null>;
};
