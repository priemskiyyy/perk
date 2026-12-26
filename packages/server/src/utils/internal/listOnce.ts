import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { ShopPlan } from "src/types/ShopPlan";

export const listOnce = (
  plans: readonly SoldPlan<string, ShopPlan>[],
): string[] => [...new Set(plans.flatMap(({ sold }) => sold.once ?? []))];
