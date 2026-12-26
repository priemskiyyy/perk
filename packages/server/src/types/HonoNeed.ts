import type {
  EntitlementKey,
  EntitlementSchema,
  LimitKey,
} from "@priemskiyyy/perk";
import type { Context, Env, Next } from "hono";

import type { WithoutCount } from "src/types/internal/WithoutCount";
import type { Refusal } from "src/types/Refusal";

type RefusalOf<
  TCode extends Refusal["code"],
  TFeature extends string,
  TPlan extends string,
> = Extract<Refusal<TFeature, TPlan>, { readonly code: TCode }>;

type RefusalResponse<
  TRefusal extends Refusal,
  TStatus extends number,
> = Response & { _data: TRefusal; _status: TStatus; _format: "json" };

type Door<TEnv extends Env, TRefusal extends Refusal> = (
  context: Context<TEnv>,
  next: Next,
) => Promise<
  | RefusalResponse<TRefusal, 402>
  | RefusalResponse<
      RefusalOf<"ACCESS_UNKNOWN", TRefusal["feature"], string>,
      503
    >
  | void
>;

/**
 * Stands in front of a route, and lets only those in who may. A limit needs
 * to know how many there are, and an entitlement has nothing to count. The
 * client of Hono knows each no by its status, down to the feature and the
 * plans that have it.
 *
 * @example
 * ```ts
 * app.post("/widgets", need("widgets", { used: countWidgets }), createWidget);
 * ```
 */
export type HonoNeed<
  TSchema extends EntitlementSchema,
  TEnv extends Env,
  TPlan extends string = string,
> = {
  <TFeature extends EntitlementKey<TSchema>>(
    feature: TFeature,
  ): Door<TEnv, RefusalOf<"NOT_INCLUDED", TFeature, TPlan>>;
  <TFeature extends keyof TSchema & string>(
    feature: WithoutCount<TSchema, TFeature>,
  ): Door<TEnv, RefusalOf<"NOT_INCLUDED", TFeature, TPlan>>;
  <TFeature extends LimitKey<TSchema>>(
    feature: TFeature,
    counted: { used: (context: Context<TEnv>) => number | Promise<number> },
  ): Door<TEnv, RefusalOf<"NOT_INCLUDED" | "LIMIT_REACHED", TFeature, TPlan>>;
};
