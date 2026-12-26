import type { Held } from "src/types/Held";
import type { AccessRules } from "src/types/internal/AccessRules";

export const isCounted = (
  held: Held,
  { catalog, testPurchases }: Pick<AccessRules, "catalog" | "testPurchases">,
): boolean => {
  if (!catalog.plans.has(held.plan)) {
    return false;
  }

  return !(
    held.status === "active" &&
    held.isTest &&
    testPurchases === "ignore"
  );
};
