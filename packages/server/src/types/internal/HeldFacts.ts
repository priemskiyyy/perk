import type { ActiveHeld } from "src/types/ActiveHeld";
import type { OverHeld } from "src/types/OverHeld";

export type OverFacts = Omit<OverHeld, "plan">;

export type HeldFacts = Omit<ActiveHeld, "plan"> | OverFacts;
