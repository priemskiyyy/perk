import type { Context, Env, MiddlewareHandler } from "hono";

import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";
import { findRefusal } from "src/utils/internal/findRefusal";

export const createNeed =
  <TEnv extends Env>({
    perk,
    owners,
  }: {
    perk: Pick<LooseServer, "for">;
    owners: (context: Context<TEnv>) => Owners | Promise<Owners>;
  }) =>
  (
    feature: string,
    counted?: { used: (context: Context<TEnv>) => number | Promise<number> },
  ): MiddlewareHandler<TEnv> =>
  async (context, next) => {
    const who = await owners(context);
    const used = await counted?.used(context);

    const found = await findRefusal(
      { perk, owners: who },
      { feature, counted: used === undefined ? undefined : { used } },
    );

    if (found === null) {
      return next();
    }

    return context.json(found.refusal, found.status);
  };
