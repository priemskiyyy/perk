import type { EntitlementSchema } from "@priemskiyyy/perk";
import type { Effect } from "effect";

import type { EffectNeed } from "src/types/EffectNeed";
import type { Handle } from "src/types/Handle";

/**
 * What `effect()` gives you.
 *
 * @example
 * ```ts
 * const { need, ask } = effect({ perk, owners });
 * ```
 */
export type EffectPerk<
  TSchema extends EntitlementSchema,
  TPlan extends string,
  TSource extends string,
  TError,
  TServices,
> = {
  need: EffectNeed<TSchema, TPlan, TSource, TError, TServices>;
  /** Everything else of `perk.for(…)`, as an effect. */
  ask: <TValue>(
    run: (mine: Handle<TSchema, TPlan, TSource>) => Promise<TValue>,
  ) => Effect.Effect<TValue, TError, TServices>;
};
