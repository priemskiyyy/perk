import type { AdapterEvidence } from "@priemskiyyy/perk";

export const VERIFICATION_INTEGRITY: ReadonlyMap<
  string,
  AdapterEvidence["integrity"]
> = new Map([
  ["VERIFIED", "verified"],
  ["VERIFIED_ON_DEVICE", "verified"],
  ["NOT_REQUESTED", "unverified"],
  ["FAILED", "failed"],
]);
