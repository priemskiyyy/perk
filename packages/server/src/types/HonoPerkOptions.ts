import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Context, Env } from "hono";

import type { AccessCalls } from "src/types/AccessCalls";
import type { Owners } from "src/types/Owners";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * What `hono()` is given.
 *
 * @example
 * ```ts
 * const { need, routes } = hono({
 *   perk,
 *   jobs: relay.jobs.perk,
 *   owners: (context: Context<Env>) => [
 *     { type: "user", id: context.get("user").id },
 *   ],
 * });
 * ```
 */
export type HonoPerkOptions<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
  TEnv extends Env,
> = {
  perk: Pick<
    PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
    "for" | "options"
  >;
  /** The calls of its jobs: `relay.jobs.perk`. */
  jobs: AccessCalls<TOwners[number], keyof TAdapters & string>;
  /** Who asks. Take it from the session, and never from what they sent. */
  owners: (
    context: Context<TEnv>,
  ) => Owners<TOwners[number]> | Promise<Owners<TOwners[number]>>;
};
