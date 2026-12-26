import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";

export type FakeBooleanEntitlement = StiggBooleanEntitlementLike & {
  type: "BOOLEAN";
  accessDeniedReason?: string;
};

export const fakeStiggNode = () => {
  const state = {
    reachable: true,
    fallbacks: new Map<string, boolean>(),
    grants: new Map<string, Set<string>>(),
  };

  const calls: string[] = [];

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const getBooleanEntitlement = async ({
    customerId,
    featureId,
  }: {
    customerId: string;
    featureId: string;
  }): Promise<FakeBooleanEntitlement> => {
    calls.push(`getBooleanEntitlement ${customerId} ${featureId}`);

    if (!state.reachable) {
      return {
        type: "BOOLEAN",
        hasAccess: state.fallbacks.get(featureId) ?? false,
        isFallback: true,
        accessDeniedReason: "Unknown",
      };
    }

    if (state.grants.get(customerId)?.has(featureId) === true) {
      return { type: "BOOLEAN", hasAccess: true, isFallback: false };
    }

    return {
      type: "BOOLEAN",
      hasAccess: false,
      isFallback: false,
      accessDeniedReason: "NoFeatureEntitlementInSubscription",
    };
  };

  const sdk = {
    getBooleanEntitlement,
    provisionCustomer: createForbiddenMethod("provisionCustomer"),
    provisionSubscription: createForbiddenMethod("provisionSubscription"),
    updateSubscription: createForbiddenMethod("updateSubscription"),
    cancelSubscription: createForbiddenMethod("cancelSubscription"),
    reportUsage: createForbiddenMethod("reportUsage"),
    reportEvent: createForbiddenMethod("reportEvent"),
    grantPromotionalEntitlements: createForbiddenMethod(
      "grantPromotionalEntitlements",
    ),
    consumeCredits: createForbiddenMethod("consumeCredits"),
  };

  return {
    sdk,
    state,
    calls,
    grant: (customerId: string, featureId: string) => {
      const grants = state.grants.get(customerId) ?? new Set<string>();

      grants.add(featureId);
      state.grants.set(customerId, grants);
    },
  };
};
