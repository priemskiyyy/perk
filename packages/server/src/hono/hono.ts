import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Context, Env } from "hono";

import { createNeed } from "src/hono/createNeed";
import { createRoutes } from "src/hono/createRoutes";
import type { AccessCalls } from "src/types/AccessCalls";
import type { HonoPerk } from "src/types/HonoPerk";
import type { HonoPerkOptions } from "src/types/HonoPerkOptions";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";

/**
 * Your access in Hono: one line for the app and all shops, and one word in
 * front of each route that not everybody may use.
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
 *
 * app
 *   .use("/perk/entitlements", signIn)
 *   .route("/perk", routes)
 *   .post("/widgets", signIn, need("widgets", { used }), createWidget);
 * ```
 */
export function hono<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
  TEnv extends Env,
>(
  options: HonoPerkOptions<
    TSchema,
    TPlans,
    TAdapters,
    TOwners,
    TTransaction,
    TEnv
  >,
): HonoPerk<TSchema, TEnv, PaidPlan<TPlans>>;

export function hono<TEnv extends Env>(options: {
  perk: Pick<LooseServer, "for" | "options">;
  jobs: AccessCalls;
  owners: (context: Context<TEnv>) => Owners | Promise<Owners>;
}): object {
  return { routes: createRoutes(options), need: createNeed(options) };
}
