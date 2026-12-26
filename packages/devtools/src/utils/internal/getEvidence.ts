import type { PerkDiagnostics } from "@priemskiyyy/perk";

export const getEvidence = (status: PerkDiagnostics["status"]) => {
  if (status.state === "ready" || status.state === "error") {
    return status.evidence;
  }

  return null;
};
