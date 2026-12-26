type Sold = {
  readonly schema: object;
  readonly plans: Readonly<Record<string, object>>;
  readonly adapters: Readonly<Record<string, { readonly plans: object }>>;
};

const isNothing = (value: unknown) => value === false || value === 0;

export const listPlanTroubles = ({
  schema,
  plans,
  adapters,
}: Sold): string[] => {
  const paid = Object.keys(plans).filter((name) => name !== "free");

  const closed = Object.keys(schema)
    .filter((feature) =>
      Object.values(plans).every((values) =>
        isNothing(Reflect.get(values, feature) ?? false),
      ),
    )
    .map((feature) => `${feature}: no plan opens it.`);

  const unsold = paid
    .filter((plan) =>
      Object.values(adapters).every(
        (adapter) => Reflect.get(adapter.plans, plan) === null,
      ),
    )
    .map((plan) => `${plan}: no shop sells it, so only a gift opens it.`);

  const twice = Object.entries(adapters).flatMap(([shop, adapter]) => {
    const sold = paid.flatMap((plan) => {
      const how: unknown = Reflect.get(adapter.plans, plan);

      return how === null ? [] : [{ plan, how: JSON.stringify(how) }];
    });

    return sold.flatMap(({ plan, how }, index) =>
      sold
        .slice(index + 1)
        .filter((other) => other.how === how)
        .map(
          (other) =>
            `${plan} and ${other.plan}: ${shop} sells both of them as ${how}, so whoever buys one has the other, too.`,
        ),
    );
  });

  return [...closed, ...unsold, ...twice];
};
