import type { PlannedKind } from "src/types/internal/PlannedKind";

/** `first` because something happened, and the others by our own plan. */
export type LookKind = "first" | PlannedKind;
