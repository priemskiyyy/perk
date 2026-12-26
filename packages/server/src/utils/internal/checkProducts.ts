import type { ShopProduct } from "src/types/internal/ShopProduct";
import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { ShopPlan } from "src/types/ShopPlan";

export const checkProducts = async ({
  shop,
  sold,
  getProduct,
}: {
  shop: string;
  sold: readonly SoldPlan<string, ShopPlan>[];
  getProduct: (id: string) => Promise<ShopProduct | null>;
}): Promise<string[]> => {
  const complain = async (id: string, isOnce: boolean) => {
    const product = await getProduct(id);

    if (product === null) {
      return [
        `${shop} has no product ${id}. Is the key of the other mode, test or live?`,
      ];
    }

    const name = `"${product.name}" (${id})`;
    const troubles: string[] = [];

    if (!product.isActive) {
      troubles.push(
        `${name} is not on sale at ${shop}. Whoever has it stays in, and nobody new can buy it.`,
      );
    }

    if (isOnce && product.isOnce === false) {
      troubles.push(
        `${name} is no product that is paid once, so nobody gets it for ever. Is it a subscription?`,
      );
    }

    if (!isOnce && product.isRecurring === false) {
      troubles.push(
        `${name} is no subscription, so it never opens anything. Is it one for \`once\`?`,
      );
    }

    return troubles;
  };

  const troubles = await Promise.all(
    sold.flatMap(({ plan, sold: { products = [], once = [] } }) =>
      [
        ...products.map((id) => complain(id, false)),
        ...once.map((id) => complain(id, true)),
      ].map(async (found) =>
        (await found).map((trouble) => `${plan}: ${trouble}`),
      ),
    ),
  );

  return troubles.flat();
};
