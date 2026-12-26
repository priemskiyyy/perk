import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";
import type { TestStage } from "src/types/TestStage";

export type LooseStage = TestStage<
  EntitlementSchema,
  PlansInput,
  ServerAdapters,
  OwnerTypes
>;
