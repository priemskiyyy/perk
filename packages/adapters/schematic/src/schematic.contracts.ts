import { entitlement, limit, Perk } from "@priemskiyyy/perk";
import type { Schematic } from "@schematichq/schematic-js";
import { expectTypeOf } from "vitest";

import { schematic } from "src/schematic";
import type { SchematicCheck } from "src/types/SchematicCheck";
import type { SchematicContext } from "src/types/SchematicContext";

declare const client: Schematic;

expectTypeOf<SchematicContext>().toExtend<
  Parameters<Schematic["setContext"]>[0]
>();

export const perk = new Perk({
  adapter: schematic({
    apiKey: "api_1",
    context: (id) => ({
      company: { id: "team_7" },
      user: { id: id ?? "visitor" },
    }),
    watch: (invalidate) => client.addFlagCheckListener("exports", invalidate),
  }),
  schema: { premium: entitlement(), exports: limit() },
});

expectTypeOf(perk.native.get()).toEqualTypeOf<null>();
expectTypeOf(
  perk.entitlement("premium").native.get(),
).toEqualTypeOf<SchematicCheck | null>();

// @ts-expect-error -- who stands behind a user id has to be said.
schematic({ apiKey: "api_1" });

// @ts-expect-error -- a key of a company is a word, never a number.
schematic({ apiKey: "api_1", context: () => ({ company: { id: 7 } }) });
