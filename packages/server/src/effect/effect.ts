import type { EntitlementSchema } from "@priemskiyyy/perk";
import { Effect } from "effect";

import { createNeedError } from "src/effect/createNeedError";
import type { EffectPerk } from "src/types/EffectPerk";
import type { Handle } from "src/types/Handle";
import type { LooseServer } from "src/types/internal/LooseServer";
import type { Owners } from "src/types/Owners";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PaidPlan } from "src/types/PaidPlan";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import { checkFeature } from "src/utils/internal/checkFeature";
import type { PerkServer } from "src/utils/PerkServer";

/**
 * Your access in Effect. Each reason is an error with a type, and `owners`
 * says who asks. It may need services of yours, and then `need` needs them,
 * too. A database that fails is a defect, and no reason.
 *
 * @example
 * ```ts
 * const { need, ask } = effect({
 *   perk,
 *   owners: Effect.map(CurrentUser, ({ id }) => [{ type: "user", id }]),
 * });
 *
 * const listQuotes = Effect.gen(function* () {
 *   yield* need("allQuotes");
 *
 *   return yield* Quotes.use(({ list }) => list());
 * });
 * ```
 */
export function effect<
  TSchema extends EntitlementSchema,
  TPlans extends PlansInput,
  TAdapters extends ServerAdapters<NoInfer<PaidPlan<TPlans>>>,
  TOwners extends OwnerTypes,
  TTransaction,
  TError,
  TServices,
>(options: {
  perk: Pick<
    PerkServer<TSchema, TPlans, TAdapters, TOwners, TTransaction>,
    "for" | "options"
  >;
  owners: Effect.Effect<Owners<TOwners[number]>, TError, TServices>;
}): EffectPerk<
  TSchema,
  PaidPlan<TPlans>,
  (keyof TAdapters & string) | "gift",
  TError,
  TServices
>;

export function effect<TError, TServices>({
  perk,
  owners,
}: {
  perk: Pick<LooseServer, "for">;
  owners: Effect.Effect<Owners, TError, TServices>;
}): object {
  const ask = <TValue>(run: (mine: Handle) => Promise<TValue>) =>
    Effect.flatMap(owners, (who) =>
      Effect.promise(() => run(perk.for(...who))),
    );

  const need = (feature: string, counted?: { used: number }) =>
    ask((mine) => checkFeature(mine, { feature, counted })).pipe(
      Effect.flatMap((answer) =>
        answer.access === "granted"
          ? Effect.succeed(answer)
          : Effect.fail(createNeedError(feature, answer)),
      ),
    );

  return { need, ask };
}
