import type { PerkDiagnostics } from "@priemskiyyy/perk";

export const getStatusState = (status: PerkDiagnostics["status"]) => {
  if (status.state === "ready" && status.refreshing) {
    return "refreshing";
  }

  return status.state;
};
