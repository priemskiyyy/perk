import type { EntitlementSchema } from "@priemskiyyy/perk";
import type {
  AccessCalls,
  OwnerTypes,
  PerkServer,
  PlansInput,
  ServerAdapters,
} from "@priemskiyyy/perk-server";
import type { Playground } from "@priemskiyyy/perk-server/play";

export type App = {
  readonly perk: PerkServer<
    EntitlementSchema,
    PlansInput,
    ServerAdapters,
    OwnerTypes
  >;
  readonly jobs: Pick<AccessCalls, "look"> | null;
  readonly playground: Playground | null;
};
