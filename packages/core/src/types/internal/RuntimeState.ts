import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";
import type { PerkStatus } from "src/types/PerkStatus";

export type RuntimeState<TNative, TNativeSnapshot, TNativeEntitlement> = {
  readonly status: PerkStatus;
  readonly native: TNative | null;
  readonly snapshot: AcceptedSnapshot<
    TNativeSnapshot,
    TNativeEntitlement
  > | null;
};
