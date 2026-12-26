import type { PerkDiagnostics } from "@priemskiyyy/perk";

import {
  LOADING_LABELS,
  PERK_STATUS_LABELS,
} from "examples/shared/lumen/constants/labels";

export const formatPerkStatus = (status: PerkDiagnostics["status"]) => {
  if (status.state === "loading") {
    return LOADING_LABELS[status.operation];
  }

  if (status.state === "ready" && status.refreshing) {
    return "Refreshing";
  }

  if (status.state === "error") {
    return status.error.code;
  }

  return PERK_STATUS_LABELS[status.state];
};
