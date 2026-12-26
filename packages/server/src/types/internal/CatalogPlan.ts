import type { Level } from "src/types/internal/Level";

export type CatalogPlan = {
  readonly brings: readonly string[];
  readonly levels: ReadonlyMap<string, Level>;
};
