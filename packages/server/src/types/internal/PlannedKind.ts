import type { WaitingKind } from "src/types/internal/WaitingKind";

/** `again` is a look that is tried again quickly at first. A waiting one asks once, and the next one is an hour later. */
export type PlannedKind = "again" | WaitingKind;
