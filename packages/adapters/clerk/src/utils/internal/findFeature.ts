import type { ClerkFeature } from "src/types/ClerkFeature";
import { ORGANIZATION_SCOPES, USER_SCOPES } from "src/utils/constants/scopes";

const isOf = (
  { user, organization }: ClerkFeature,
  scope: string | undefined,
) => {
  if (USER_SCOPES.includes(scope)) {
    return user;
  }

  if (ORGANIZATION_SCOPES.includes(scope)) {
    return organization;
  }

  return scope === undefined;
};

export const findFeature = (
  features: readonly ClerkFeature[],
  key: string,
): ClerkFeature | null => {
  const [slug, scope] = key.split(":").reverse();

  return (
    features.find((feature) => feature.slug === slug && isOf(feature, scope)) ??
    null
  );
};
