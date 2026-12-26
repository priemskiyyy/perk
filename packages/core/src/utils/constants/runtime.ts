import type { RuntimeState } from "src/types/internal/RuntimeState";
import type { PerkStatus } from "src/types/PerkStatus";

export const IDLE_PERK_STATUS = Object.freeze({
  state: "idle",
}) satisfies PerkStatus;

export const DISPOSED_PERK_STATUS = Object.freeze({
  state: "disposed",
}) satisfies PerkStatus;

export const IDLE_RUNTIME_STATE: RuntimeState<never, never, never> =
  Object.freeze({ status: IDLE_PERK_STATUS, native: null, snapshot: null });

export const DISPOSED_RUNTIME_STATE: RuntimeState<never, never, never> =
  Object.freeze({ status: DISPOSED_PERK_STATUS, native: null, snapshot: null });
