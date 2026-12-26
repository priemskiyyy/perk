import type { HeldFacts } from "src/types/internal/HeldFacts";

export type ShopPurchase = {
  readonly products: readonly string[];
  readonly isOnce: boolean;
  readonly tell: () => HeldFacts | null;
};
