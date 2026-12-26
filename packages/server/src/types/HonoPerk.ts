import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Env } from "hono";

import type { createRoutes } from "src/hono/createRoutes";
import type { HonoNeed } from "src/types/HonoNeed";

/**
 * What `hono()` gives you.
 *
 * @example
 * ```ts
 * const { need, routes }: HonoPerk<typeof schema, Env> = hono(options);
 * ```
 */
export type HonoPerk<
  TSchema extends EntitlementSchema,
  TEnv extends Env,
  TPlan extends string = string,
> = {
  /**
   * `GET /entitlements` for the app, and `/webhooks/<name>` for each shop, so
   * none can be forgotten. A shop has no session: put your sign in only in
   * front of `/entitlements`.
   */
  routes: ReturnType<typeof createRoutes<TEnv>>;
  /** In front of a route of yours. It answers with a `Refusal`. */
  need: HonoNeed<TSchema, TEnv, TPlan>;
};
