import type { Leaf, Part } from "@priemskiyyy/relay";

import type { AccessCalls } from "src/types/AccessCalls";
import type { Change } from "src/types/Change";

/**
 * The jobs of a server, for `new Relay({ jobs: { perk: perk.jobs } })`. The
 * worker brings one handler, `changed`.
 *
 * @example
 * ```ts
 * const jobs: AccessPart<"user", "premium", "web"> = perk.jobs;
 * ```
 */
export type AccessPart<
  TType extends string = string,
  TPlan extends string = string,
  TSource extends string = string,
> = Part<
  { changed: Leaf<Change<TType, TPlan, TSource | "gift">, object> },
  AccessCalls<TType, TSource>,
  { [TName in TSource]: { [type: string]: Leaf<unknown, unknown, object> } }
>;
