import type { EntitlementAccess, PerkStatus } from "@priemskiyyy/perk";

import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";
import type { SwitchResult } from "examples/shared/lumen/types/SwitchResult";
import type { Tone } from "examples/shared/ui/types/Tone";

export const ACCESS_TONES: Record<EntitlementAccess, Tone> = {
  unknown: "warning",
  granted: "positive",
  denied: "danger",
};

export const PERK_STATUS_TONES: Record<PerkStatus["state"], Tone> = {
  idle: "neutral",
  loading: "info",
  ready: "positive",
  error: "danger",
  disposed: "neutral",
};

export const SWITCH_TONES: Record<SwitchResult["state"], Tone> = {
  pending: "info",
  completed: "positive",
  superseded: "neutral",
  failed: "danger",
};

export const REQUEST_TONES: Record<NetworkRequest["outcome"], Tone> = {
  accepted: "positive",
  failed: "danger",
  aborted: "warning",
};
