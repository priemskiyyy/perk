import type { PerkErrorCode } from "@priemskiyyy/perk";

export type SwitchResult =
  | { state: "pending" }
  | { state: "completed" }
  | { state: "superseded" }
  | { state: "failed"; code: PerkErrorCode };
