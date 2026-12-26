import type { EntitlementSchema } from "@priemskiyyy/perk";

import type { Catalog } from "src/types/internal/Catalog";
import type { CatalogPlan } from "src/types/internal/CatalogPlan";
import type { Feature } from "src/types/internal/Feature";
import type { Level } from "src/types/internal/Level";
import type { PlansInput } from "src/types/PlansInput";
import { createConfigurationError } from "src/utils/internal/createConfigurationError";
import { getBest } from "src/utils/internal/getBest";

const INCLUDES = "includes";

const isAmount = (value: unknown): value is Level =>
  value === "unlimited" ||
  (typeof value === "number" && Number.isInteger(value) && value >= 0);

const isLevel = (
  value: unknown,
  kind: EntitlementSchema[string]["kind"],
): value is Level =>
  kind === "limit" ? isAmount(value) : typeof value === "boolean";

const readLevel = (
  schema: EntitlementSchema,
  { plan, name, value }: { plan: string; name: string; value: unknown },
): Level => {
  const definition = Object.hasOwn(schema, name) ? schema[name] : undefined;

  if (definition === undefined) {
    throw createConfigurationError(
      `The plan "${plan}" names "${name}", and the schema has no entitlement or limit of this name.`,
    );
  }

  if (!isLevel(value, definition.kind)) {
    throw createConfigurationError(
      definition.kind === "limit"
        ? `The plan "${plan}" needs a whole number or "unlimited" for the limit "${name}".`
        : `The plan "${plan}" needs true or false for the entitlement "${name}".`,
    );
  }

  return value;
};

const readLevels = (
  schema: EntitlementSchema,
  { plan, values }: { plan: string; values: object },
): [string, Level][] =>
  Object.entries(values)
    .filter(([name]) => name !== INCLUDES)
    .map(([name, value]) => [name, readLevel(schema, { plan, name, value })]);

const readIncluded = (plan: object): string[] => {
  const included: unknown = Reflect.get(plan, INCLUDES);

  if (!Array.isArray(included)) {
    return [];
  }

  return included.map((one) => `${one}`);
};

const collectPlans = (
  paid: ReadonlyMap<string, object>,
  { plan, path }: { plan: string; path: readonly string[] },
): string[] => {
  if (path.includes(plan)) {
    throw createConfigurationError(
      `The plans include each other: ${[...path, plan].join(" > ")}.`,
    );
  }

  const found = paid.get(plan);

  if (found === undefined) {
    throw createConfigurationError(
      `The plan "${path.at(-1)}" includes "${plan}", which is no paid plan.`,
    );
  }

  return [
    plan,
    ...readIncluded(found).flatMap((one) =>
      collectPlans(paid, { plan: one, path: [...path, plan] }),
    ),
  ];
};

export const createCatalog = (
  schema: EntitlementSchema,
  { free, ...others }: PlansInput,
): Catalog => {
  if (Object.hasOwn(schema, INCLUDES)) {
    throw createConfigurationError(
      `No entitlement or limit can be called "${INCLUDES}".`,
    );
  }

  const paid = new Map(Object.entries(others));

  const createFeature = ([name, { key = name }]: [
    string,
    EntitlementSchema[string],
  ]): [string, Feature] => [
    name,
    {
      key,
      free: readLevel(schema, {
        plan: "free",
        name,
        value: Reflect.get(free, name),
      }),
    },
  ];

  const createPlan = (plan: string): [string, CatalogPlan] => {
    const brings = [...new Set(collectPlans(paid, { plan, path: [] }))];
    const levels = new Map<string, Level>();

    const found = brings.flatMap((one) =>
      readLevels(schema, { plan: one, values: paid.get(one) ?? {} }),
    );

    for (const [name, level] of found) {
      levels.set(name, getBest([level], levels.get(name) ?? level));
    }

    return [plan, { brings, levels }];
  };

  return {
    features: new Map(Object.entries(schema).map(createFeature)),
    plans: new Map([...paid.keys()].map(createPlan)),
  };
};
