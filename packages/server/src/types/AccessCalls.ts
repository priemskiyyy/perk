import type { Ordered } from "@priemskiyyy/relay";

import type { Owner } from "src/types/Owner";

/**
 * What `relay.jobs.perk` can do: one door for the webhooks of each shop,
 * `look` when something may have changed for somebody, and `again` to look at
 * everybody now. Nobody is believed: each of them only asks the shops.
 *
 * @example
 * ```ts
 * app.post("/webhooks/web", ({ req }) => relay.jobs.perk.web(req.raw));
 *
 * await relay.jobs.perk.look({ type: "user", id: "ada" });
 * ```
 */
export type AccessCalls<
  TType extends string = string,
  TSource extends string = string,
> = {
  readonly [TName in TSource]: (request: Request) => Promise<Response>;
} & {
  readonly look: (owner: Owner<TType>) => Promise<Ordered[]>;
  readonly again: () => Promise<Ordered[]>;
};
