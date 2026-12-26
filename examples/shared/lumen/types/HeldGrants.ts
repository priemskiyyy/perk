import type { Grant } from "examples/shared/lumen/types/Grant";

export type HeldGrants = ReadonlyMap<string, ReadonlyMap<string, Grant>>;
