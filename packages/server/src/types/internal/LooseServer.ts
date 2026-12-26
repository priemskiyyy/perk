import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { PerkServer } from "src/utils/PerkServer";

export type LooseServer<TTransaction = unknown> = PerkServer<
  EntitlementSchema,
  PlansInput,
  ServerAdapters,
  OwnerTypes,
  TTransaction
>;
