import type {
  EntitlementKey,
  EntitlementSchema,
  LimitKey,
} from "@priemskiyyy/perk";
import type { Effect } from "effect";

import type { AccessUnknown } from "src/effect/AccessUnknown";
import type { LimitReached } from "src/effect/LimitReached";
import type { NotIncluded } from "src/effect/NotIncluded";
import type { CountedAnswer } from "src/types/CountedAnswer";
import type { EntitlementAnswer } from "src/types/EntitlementAnswer";
import type { WithoutCount } from "src/types/internal/WithoutCount";

type Granted<TAnswer> = Extract<TAnswer, { readonly access: "granted" }>;

/**
 * Goes on, or fails with the reason. Only a limit can be reached, and the
 * types know that.
 *
 * @example
 * ```ts
 * const { left } = yield* need("widgets", { used: 3 });
 * ```
 */
export type EffectNeed<
  TSchema extends EntitlementSchema,
  TPlan extends string,
  TSource extends string,
  TError,
  TServices,
> = {
  (
    feature: EntitlementKey<TSchema>,
  ): Effect.Effect<
    Granted<EntitlementAnswer<TPlan, TSource>>,
    NotIncluded | AccessUnknown | TError,
    TServices
  >;
  <TFeature extends keyof TSchema & string>(
    feature: WithoutCount<TSchema, TFeature>,
  ): Effect.Effect<
    Granted<EntitlementAnswer<TPlan, TSource>>,
    NotIncluded | AccessUnknown | TError,
    TServices
  >;
  (
    feature: LimitKey<TSchema>,
    counted: { used: number },
  ): Effect.Effect<
    Granted<CountedAnswer<TPlan, TSource>>,
    NotIncluded | LimitReached | AccessUnknown | TError,
    TServices
  >;
};
