import { Hono } from "hono";
import type { Context, Env } from "hono";

import type { AccessCalls } from "src/types/AccessCalls";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";
import { readSnapshot } from "src/utils/internal/readSnapshot";

export const createRoutes = <TEnv extends Env>({
  perk,
  jobs,
  owners,
}: {
  perk: Pick<LooseServer, "for" | "options">;
  jobs: AccessCalls;
  owners: (context: Context<TEnv>) => Owners | Promise<Owners>;
}) => {
  const routes = new Hono<TEnv>().get("/entitlements", async (context) => {
    const snapshot = await readSnapshot({
      perk,
      jobs,
      owners: await owners(context),
      mode: context.req.query("mode"),
    });

    return context.json(snapshot, 200, { "cache-control": "no-store" });
  });

  for (const name of Object.keys(perk.options.adapters)) {
    const addresses = [`/webhooks/${name}`, `/webhooks/${name}/`];

    routes.on(["GET", "POST"], addresses, async (context) => {
      const response = await jobs[name]?.(context.req.raw);

      return response ?? context.notFound();
    });
  }

  return routes;
};
