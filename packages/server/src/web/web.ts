import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { WebContext } from "src/types/internal/WebContext";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { WebPerk } from "src/types/WebPerk";
import type { WebPerkOptions } from "src/types/WebPerkOptions";
import { findRefusal } from "src/utils/internal/findRefusal";
import { createHandle } from "src/web/createHandle";

/**
 * Your access wherever a `Request` comes in and a `Response` goes out: Next.js,
 * SvelteKit, Astro, React Router, TanStack Start, Nitro, Elysia, Bun, Deno and
 * Workers. One handler for the app and all shops, and one word in front of
 * what not everybody may do.
 *
 * @example
 * ```ts
 * export const { handle, need } = web({
 *   perk,
 *   jobs: relay.jobs.perk,
 *   owners: async (request) => {
 *     const session = await getSession(request);
 *
 *     return session === null ? null : [{ type: "user", id: session.userId }];
 *   },
 * });
 *
 * // app/api/perk/[...path]/route.ts in Next.js
 * export { handle as GET, handle as POST };
 * ```
 */
export function web<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
>(
  options: WebPerkOptions<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
): WebPerk<TSchema>;

export function web(options: WebContext): object {
  const { perk, owners } = options;

  return {
    handle: createHandle(options),
    need: async (
      request: Request,
      feature: string,
      counted?: { used: number },
    ) => {
      const who = await owners(request);

      if (who === null) {
        return new Response(null, { status: 401 });
      }

      const found = await findRefusal(
        { perk, owners: who },
        { feature, counted },
      );

      if (found === null) {
        return null;
      }

      return Response.json(found.refusal, { status: found.status });
    },
  };
}
