import type { AccessStore } from "src/types/AccessStore";
import type { AccessRules } from "src/types/internal/AccessRules";
import type { OwnerTypes } from "src/types/OwnerTypes";
import type { ServerEntitlementAdapter } from "src/types/ServerEntitlementAdapter";

export type ServerContext<TTransaction> = {
  readonly rules: AccessRules;
  readonly owners: OwnerTypes;
  readonly adapters: ReadonlyMap<string, ServerEntitlementAdapter>;
  readonly store: AccessStore<TTransaction>;
  readonly now: () => Promise<number>;
  readonly onTrouble: (trouble: { adapter: string; error: unknown }) => void;
};
