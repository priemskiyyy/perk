import type { PerkDiagnostics } from "@priemskiyyy/perk";

export const formatStatus = (status: PerkDiagnostics["status"]) => {
  if (status.state === "loading") {
    return `loading · ${status.operation}`;
  }

  if (status.state === "ready" && status.refreshing) {
    return "ready · refreshing";
  }

  if (status.state === "error") {
    return `error · ${status.error.code}`;
  }

  return status.state;
};
