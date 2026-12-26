import type { EntitlementAccess, PerkStatus } from "@priemskiyyy/perk";

import type { GrantSource } from "examples/shared/lumen/types/GrantSource";
import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";
import type { Plan } from "examples/shared/lumen/types/Plan";
import type { SwitchResult } from "examples/shared/lumen/types/SwitchResult";

export const ACCESS_LABELS: Record<EntitlementAccess, string> = {
  unknown: "Unknown",
  granted: "Granted",
  denied: "Denied",
};

export const PERK_STATUS_LABELS: Record<PerkStatus["state"], string> = {
  idle: "Not started",
  loading: "Loading",
  ready: "Ready",
  error: "Error",
  disposed: "Disposed",
};

export const LOADING_LABELS: Record<
  Extract<PerkStatus, { state: "loading" }>["operation"],
  string
> = {
  start: "Starting",
  identity: "Switching",
  refresh: "Reading",
};

export const SWITCH_LABELS: Record<SwitchResult["state"], string> = {
  pending: "Switching",
  completed: "Completed",
  superseded: "Superseded",
  failed: "Failed",
};

export const REQUEST_LABELS: Record<NetworkRequest["outcome"], string> = {
  accepted: "200",
  failed: "503",
  aborted: "Aborted",
};

export const GRANT_SOURCE_LABELS: Record<GrantSource, string> = {
  plan: "Pro plan",
  trial: "Trial",
  purchase: "Purchase",
};

export const PLAN_LABELS: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
};

export const ACCESS_MEANINGS: Record<EntitlementAccess, string> = {
  unknown:
    "Not decided yet: before the first answer, and while an account switch runs. Lumen shows the feature as checking.",
  granted: "Your API grants it to this account. Lumen unlocks the feature.",
  denied:
    "Your API answered, and this account does not have it. Lumen locks the feature and offers Pro.",
};

export const ACCESS_ORDER: EntitlementAccess[] = [
  "unknown",
  "granted",
  "denied",
];
