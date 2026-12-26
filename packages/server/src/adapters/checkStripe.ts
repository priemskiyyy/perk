import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { StripeLike } from "src/types/StripeLike";
import type { StripePlan } from "src/types/StripePlan";
import { askUnlessMissing } from "src/utils/internal/askUnlessMissing";

const checkProduct = async (sdk: StripeLike, id: string) => {
  const product = await askUnlessMissing(() => sdk.products.retrieve(id));

  if (product === null) {
    return [
      `Stripe has no product ${id}. Is the key of the other mode, test or live?`,
    ];
  }

  if (product.active) {
    return [];
  }

  return [
    `"${product.name}" (${id}) is archived at Stripe. Whoever has it stays in, and nobody new can buy it.`,
  ];
};

export const checkStripe = async (
  sdk: StripeLike,
  plans: readonly SoldPlan<string, StripePlan>[],
): Promise<string[]> => {
  const troubles = await Promise.all(
    plans.flatMap(({ plan, sold }) =>
      sold.products.map(async (id) =>
        (await checkProduct(sdk, id)).map((trouble) => `${plan}: ${trouble}`),
      ),
    ),
  );

  return troubles.flat();
};
