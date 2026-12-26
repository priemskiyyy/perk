import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { AccessStore } from "src/types/AccessStore";
import type { ServerSettings } from "src/types/internal/ServerSettings";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { PlansInput } from "src/types/PlansInput";
import type { ServerAdapters } from "src/types/ServerAdapters";

export type ContextOptions<
  TSource extends string,
  TTransaction,
> = ServerSettings<TSource> & {
  schema: EntitlementSchema;
  plans: PlansInput;
  store: AccessStore<TTransaction>;
  adapters: ServerAdapters;
  owners?: OwnerTypes;
};
