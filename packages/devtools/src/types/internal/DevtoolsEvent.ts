import type { DevtoolsEntry } from "src/types/internal/DevtoolsEntry";

export type DevtoolsEvent = DevtoolsEntry & { id: number; at: number };
