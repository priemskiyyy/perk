import type { RevenueCatWebEntitlementInfoLike } from "src/types/RevenueCatWebEntitlementInfoLike";

export type FakeEntitlementInfo = RevenueCatWebEntitlementInfoLike & {
  identifier: string;
  willRenew: boolean;
};

export type FakeCustomerInfo = {
  entitlements: {
    active: Record<string, FakeEntitlementInfo>;
    all: Record<string, FakeEntitlementInfo>;
  };
  requestDate: Date;
};

type Grant = Pick<FakeEntitlementInfo, "isActive" | "expirationDate">;

const ANONYMOUS_PREFIX = "$RCAnonymousID:";

export const fakeRevenueCatWeb = ({
  appUserId = `${ANONYMOUS_PREFIX}1`,
  requestDate = new Date("2026-09-24T12:00:00.000Z"),
}: {
  appUserId?: string;
  requestDate?: Date;
} = {}) => {
  let anonymousUsers = 1;

  const state = {
    appUserId,
    requestDate,
    grants: new Map<string, Map<string, Grant>>(),
  };

  const calls: string[] = [];

  const getCustomerInfo = (): FakeCustomerInfo => {
    const all: Record<string, FakeEntitlementInfo> = {};
    const active: Record<string, FakeEntitlementInfo> = {};

    for (const [identifier, grant] of state.grants.get(state.appUserId) ?? []) {
      const info = { identifier, willRenew: true, ...grant };

      all[identifier] = info;

      if (grant.isActive) {
        active[identifier] = info;
      }
    }

    return {
      entitlements: { active, all },
      requestDate: state.requestDate,
    };
  };

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const instance = {
    getCustomerInfo: async () => {
      calls.push("getCustomerInfo");

      return getCustomerInfo();
    },
    getAppUserId: () => {
      calls.push("getAppUserId");

      return state.appUserId;
    },
    isAnonymous: () => {
      calls.push("isAnonymous");

      return state.appUserId.startsWith(ANONYMOUS_PREFIX);
    },
    changeUser: async (newAppUserId: string) => {
      calls.push(`changeUser ${newAppUserId}`);
      state.appUserId = newAppUserId;

      return getCustomerInfo();
    },
    identifyUser: createForbiddenMethod("identifyUser"),
    purchase: createForbiddenMethod("purchase"),
    purchasePackage: createForbiddenMethod("purchasePackage"),
    presentPaywall: createForbiddenMethod("presentPaywall"),
    presentExpressPurchaseButton: createForbiddenMethod(
      "presentExpressPurchaseButton",
    ),
    getOfferings: createForbiddenMethod("getOfferings"),
  };

  const sdk = {
    getSharedInstance: () => {
      calls.push("getSharedInstance");

      return instance;
    },
    generateRevenueCatAnonymousAppUserId: () => {
      anonymousUsers += 1;

      return `${ANONYMOUS_PREFIX}${anonymousUsers}`;
    },
  };

  return {
    sdk,
    instance,
    state,
    calls,
    grant: (
      user: string,
      identifier: string,
      grant: Grant = { isActive: true, expirationDate: null },
    ) => {
      const grants = state.grants.get(user) ?? new Map<string, Grant>();

      grants.set(identifier, grant);
      state.grants.set(user, grants);
    },
  };
};
