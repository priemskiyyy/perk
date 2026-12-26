import type { AdapterEvidence } from "@priemskiyyy/perk";

export const UNKNOWN_EVIDENCE = Object.freeze({
  source: "unknown",
  issuedAt: null,
  revalidatedAt: null,
  integrity: "unknown",
}) satisfies AdapterEvidence;
