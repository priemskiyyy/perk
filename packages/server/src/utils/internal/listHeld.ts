import type { Held } from "src/types/Held";
import type { ShopPurchase } from "src/types/internal/ShopPurchase";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { ShopPlan } from "src/types/ShopPlan";
import { getLatestOver } from "src/utils/internal/getLatestOver";

const isOfPlan = (
  { products = [], once = [] }: ShopPlan,
  purchase: ShopPurchase,
) => {
  const sold = purchase.isOnce ? once : products;

  return purchase.products.some((id) => sold.includes(id));
};

export const listHeld = <TPlan extends string>(
  { plan, sold }: SoldPlan<TPlan, ShopPlan>,
  purchases: readonly ShopPurchase[],
): Held<TPlan>[] => {
  const facts = purchases
    .filter((purchase) => isOfPlan(sold, purchase))
    .flatMap(({ tell }) => tell() ?? []);

  const open = facts.filter((one) => one.status === "active");

  if (open.length > 0) {
    return open.map((one) => ({ plan, ...one }));
  }

  return getLatestOver(
    facts
      .filter((one) => one.status === "over")
      .map((one) => ({ plan, ...one })),
  );
};
