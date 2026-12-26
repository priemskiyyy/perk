import type { CatalogPlan } from "src/types/internal/CatalogPlan";
import type { Feature } from "src/types/internal/Feature";

export type Catalog = {
  readonly features: ReadonlyMap<string, Feature>;
  readonly plans: ReadonlyMap<string, CatalogPlan>;
};
