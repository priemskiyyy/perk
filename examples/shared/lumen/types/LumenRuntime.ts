import type { ObservableValue } from "@priemskiyyy/perk";

import type { AccountId } from "examples/shared/lumen/types/AccountId";
import type { EventLog } from "examples/shared/lumen/types/EventLog";
import type { LumenPerk } from "examples/shared/lumen/types/LumenPerk";
import type { SwitchAttempt } from "examples/shared/lumen/types/SwitchAttempt";
import type { TimelineEntry } from "examples/shared/lumen/types/TimelineEntry";

export type LumenRuntime = {
  perk: LumenPerk;
  timeline: EventLog<TimelineEntry>;
  switches: ObservableValue<SwitchAttempt[]>;
  now: () => number;
  start: (account: AccountId | null) => void;
  switchAccount: (account: AccountId | null) => void;
  refresh: () => void;
  dispose: () => void;
};
