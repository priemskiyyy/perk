import type { StiggBooleanEntitlementLike } from "src/types/StiggBooleanEntitlementLike";

export type FakeBooleanEntitlement = StiggBooleanEntitlementLike & {
  type: "BOOLEAN";
  accessDeniedReason?: string;
};

type EntitlementsUpdatedListener = () => void;

export const fakeStigg = ({
  customerId = null,
}: { customerId?: string | null } = {}) => {
  const state = {
    customerId,
    reachable: true,
    grants: new Map<string, Set<string>>(),
  };

  const calls: string[] = [];
  const listeners = new Set<EntitlementsUpdatedListener>();

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const getBooleanEntitlement = ({
    featureId,
  }: {
    featureId: string;
  }): FakeBooleanEntitlement => {
    calls.push(`getBooleanEntitlement ${featureId}`);

    if (state.customerId === null || !state.reachable) {
      return {
        type: "BOOLEAN",
        hasAccess: false,
        isFallback: true,
        accessDeniedReason: "Unknown",
      };
    }

    if (state.grants.get(state.customerId)?.has(featureId) === true) {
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
    get isCustomerLoaded() {
      return state.customerId !== null && state.reachable;
    },
    getBooleanEntitlement,
    setCustomerId: async (id: string) => {
      calls.push(`setCustomerId ${id}`);
      state.customerId = id;
    },
    clearCustomer: () => {
      calls.push("clearCustomer");
      state.customerId = null;
    },
    refresh: async () => {
      calls.push("refresh");
    },
    addListener: (
      eventName: "entitlementsUpdated",
      listener: EntitlementsUpdatedListener,
    ) => {
      calls.push(`addListener ${eventName}`);
      listeners.add(listener);
    },
    removeListener: (
      eventName: "entitlementsUpdated",
      listener: EntitlementsUpdatedListener,
    ) => {
      calls.push(`removeListener ${eventName}`);
      listeners.delete(listener);
    },
    applySubscription: createForbiddenMethod("applySubscription"),
    getPaywall: createForbiddenMethod("getPaywall"),
    getCheckoutState: createForbiddenMethod("getCheckoutState"),
    createPaymentSession: createForbiddenMethod("createPaymentSession"),
    waitForCheckoutCompleted: createForbiddenMethod("waitForCheckoutCompleted"),
    saveAutomaticRechargeConfiguration: createForbiddenMethod(
      "saveAutomaticRechargeConfiguration",
    ),
  };

  return {
    sdk,
    state,
    calls,
    listeners,
    grant: (customer: string, featureId: string) => {
      const grants = state.grants.get(customer) ?? new Set<string>();

      grants.add(featureId);
      state.grants.set(customer, grants);
    },
    emitEntitlementsUpdated: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
};
