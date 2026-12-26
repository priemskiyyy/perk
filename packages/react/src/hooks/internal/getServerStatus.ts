import type { PerkStatus } from "@priemskiyyy/perk";

const IDLE_PERK_STATUS = { state: "idle" } satisfies PerkStatus;

export const getServerStatus = (): PerkStatus => IDLE_PERK_STATUS;
