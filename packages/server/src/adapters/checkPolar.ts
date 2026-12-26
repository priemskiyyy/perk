import type { SoldPlan } from "src/types/internal/SoldPlan";
import type { PolarLike } from "src/types/PolarLike";
import type { PolarPlan } from "src/types/PolarPlan";
import type { PolarProductLike } from "src/types/PolarProductLike";

const PAGE_SIZE = 100;

const listProducts = async (
  sdk: PolarLike,
  search: { id: string[] } | { benefit_id: string[] },
) => {
  const products: PolarProductLike[] = [];

  for await (const product of sdk.products.iterList({
    ...search,
    limit: PAGE_SIZE,
  })) {
    products.push(product);
  }

  return products;
};

const checkPlan = (
  { plan, sold: { benefit, products } }: SoldPlan<string, PolarPlan>,
  known: ReadonlyMap<string, PolarProductLike>,
) => {
  const named = products.flatMap((id) => {
    const product = known.get(id);

    if (product === undefined) {
      return [`${plan}: Polar has no product ${id}.`];
    }

    if (product.benefits.some((one) => one.id === benefit)) {
      return [];
    }

    return [
      `${plan}: "${product.name}" (${id}) does not grant the benefit ${benefit}, so whoever buys it gets nothing.`,
    ];
  });

  const forgotten = [...known.values()]
    .filter(({ benefits }) => benefits.some(({ id }) => id === benefit))
    .filter(({ id }) => !products.includes(id))
    .map(
      ({ id, name }) =>
        `${plan}: "${name}" (${id}) grants the benefit ${benefit}, and \`products\` does not name it, so it looks as if it was paid once and for ever.`,
    );

  return [...named, ...forgotten];
};

const checkGracePeriod = async (
  sdk: PolarLike,
  products: Iterable<PolarProductLike>,
) => {
  const ids = new Set(
    Array.from(products, ({ organization_id }) => organization_id),
  );

  const organizations = await Promise.all(
    [...ids].map((id) => sdk.organizations.get(id)),
  );

  if (
    organizations.every(
      ({ subscription_settings }) =>
        subscription_settings.benefit_revocation_grace_period > 0,
    )
  ) {
    return [];
  }

  return [
    "The grace period is off at Polar, so a declined card locks people out at once. It is in the settings of your organization there.",
  ];
};

export const checkPolar = async (
  sdk: PolarLike,
  plans: readonly SoldPlan<string, PolarPlan>[],
): Promise<string[]> => {
  const ids = plans.flatMap(({ sold }) => sold.products);
  const benefits = plans.map(({ sold }) => sold.benefit);

  const found = await Promise.all([
    ids.length === 0 ? [] : listProducts(sdk, { id: ids }),
    benefits.length === 0 ? [] : listProducts(sdk, { benefit_id: benefits }),
  ]);

  const known = new Map(found.flat().map((product) => [product.id, product]));

  return [
    ...plans.flatMap((plan) => checkPlan(plan, known)),
    ...(await checkGracePeriod(sdk, known.values())),
  ];
};
