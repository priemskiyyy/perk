import type { Catalog } from "src/types/internal/Catalog";

export type AccessRules = {
  readonly catalog: Catalog;
  readonly marks: ReadonlyMap<string, string>;
  readonly sold: ReadonlyMap<string, readonly string[]>;
  readonly lateRenewal: number;
  readonly testPurchases: "open" | "ignore";
};
