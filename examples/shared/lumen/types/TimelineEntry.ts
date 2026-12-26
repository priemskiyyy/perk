import type { TimelineChange } from "examples/shared/lumen/types/TimelineChange";

export type TimelineEntry = TimelineChange & { id: number; at: number };
