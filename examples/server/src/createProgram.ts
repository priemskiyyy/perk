import { effect } from "@priemskiyyy/perk-server/effect";
import { Context, Effect } from "effect";

import type { LumenPerk } from "src/types/LumenPerk";

export class CurrentUser extends Context.Service<CurrentUser, { id: string }>()(
  "CurrentUser",
) {}

export const createProgram = <TTransaction>(perk: LumenPerk<TTransaction>) => {
  const { need } = effect({
    perk,
    owners: Effect.map(CurrentUser, ({ id }) => [{ type: "user", id }]),
  });

  return need("hdExport").pipe(
    Effect.map(() => "6000 px"),
    Effect.catchTag("NotIncluded", ({ plans }) =>
      Effect.succeed(`Try ${plans.join(" or ")}`),
    ),
  );
};
