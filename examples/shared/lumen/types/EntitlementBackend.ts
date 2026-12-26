import type { AdapterIdentity, ObservableValue } from "@priemskiyyy/perk";
import type { HttpAdapterOptions } from "@priemskiyyy/perk-http";

import type { BackendState } from "examples/shared/lumen/types/BackendState";
import type { EntitlementRecord } from "examples/shared/lumen/types/EntitlementRecord";
import type { EntitlementsResponse } from "examples/shared/lumen/types/EntitlementsResponse";
import type { EventLog } from "examples/shared/lumen/types/EventLog";
import type { HeldGrants } from "examples/shared/lumen/types/HeldGrants";
import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";

type LumenAdapterOptions = HttpAdapterOptions<
  EntitlementsResponse,
  EntitlementRecord
>;

export type EntitlementBackend = {
  request: LumenAdapterOptions["request"];
  identify: NonNullable<LumenAdapterOptions["identify"]>;
  requests: EventLog<NetworkRequest>;
  state: ObservableValue<BackendState>;
  session: ObservableValue<AdapterIdentity>;
  grants: ObservableValue<HeldGrants>;
  setLatency: (latency: number) => void;
  setOffline: (offline: boolean) => void;
  failNextRequest: () => void;
  purchase: (key: string) => void;
  startTrial: (key: string) => void;
  refund: (key: string) => void;
  switchBehindPerk: () => void;
};
