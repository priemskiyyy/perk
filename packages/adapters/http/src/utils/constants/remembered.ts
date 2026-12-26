import type { UnknownEntitlement } from "src/types/UnknownEntitlement";

export const DEFAULT_LONGEST = 30 * 24 * 60 * 60 * 1_000;

export const DEFAULT_PATIENCE = 8_000;

export const UNKNOWN_ENTITLEMENT: UnknownEntitlement = Object.freeze({
  access: "unknown",
  recheckAt: null,
});
