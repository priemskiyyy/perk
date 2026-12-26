import type { RevenueCatEntitlementInfoLike } from "src/types/RevenueCatEntitlementInfoLike";

export type FakeEntitlementInfo = RevenueCatEntitlementInfoLike & {
  identifier: string;
  willRenew: boolean;
};

export type FakeCustomerInfo = {
  entitlements: {
    active: Record<string, FakeEntitlementInfo>;
    all: Record<string, FakeEntitlementInfo>;
    verification: string;
  };
  requestDate: string;
};

type Grant = Pick<FakeEntitlementInfo, "isActive" | "expirationDateMillis">;

type CustomerInfoListener = (customerInfo: FakeCustomerInfo) => void;

const ANONYMOUS_PREFIX = "$RCAnonymousID:";

export const fakeRevenueCat = ({
  appUserID = `${ANONYMOUS_PREFIX}1`,
  verification = "NOT_REQUESTED",
  requestDate = "2026-09-24T12:00:00.000Z",
}: {
  appUserID?: string;
  verification?: string;
  requestDate?: string;
} = {}) => {
  let anonymousUsers = 1;

  const state = {
    appUserID,
    anonymous: appUserID.startsWith(ANONYMOUS_PREFIX),
    verification,
    requestDate,
    grants: new Map<string, Map<string, Grant>>(),
  };

  const calls: string[] = [];
  const listeners = new Set<CustomerInfoListener>();

  const getCustomerInfo = (): FakeCustomerInfo => {
    const all: Record<string, FakeEntitlementInfo> = {};
    const active: Record<string, FakeEntitlementInfo> = {};

    for (const [identifier, grant] of state.grants.get(state.appUserID) ?? []) {
      const info = { identifier, willRenew: true, ...grant };

      all[identifier] = info;

      if (grant.isActive) {
        active[identifier] = info;
      }
    }

    return {
      entitlements: { active, all, verification: state.verification },
      requestDate: state.requestDate,
    };
  };

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const sdk = {
    getCustomerInfo: async () => {
      calls.push("getCustomerInfo");

      return getCustomerInfo();
    },
    getAppUserID: async () => {
      calls.push("getAppUserID");

      return state.appUserID;
    },
    isAnonymous: async () => {
      calls.push("isAnonymous");

      return state.anonymous;
    },
    logIn: async (id: string) => {
      calls.push(`logIn ${id}`);
      state.appUserID = id;
      state.anonymous = false;

      return { customerInfo: getCustomerInfo(), created: false };
    },
    logOut: async () => {
      calls.push("logOut");

      if (state.anonymous) {
        throw new Error("LogOut was called but the current user is anonymous.");
      }

      anonymousUsers += 1;
      state.appUserID = `${ANONYMOUS_PREFIX}${anonymousUsers}`;
      state.anonymous = true;

      return getCustomerInfo();
    },
    invalidateCustomerInfoCache: async () => {
      calls.push("invalidateCustomerInfoCache");
    },
    addCustomerInfoUpdateListener: (listener: CustomerInfoListener) => {
      listeners.add(listener);
    },
    removeCustomerInfoUpdateListener: (listener: CustomerInfoListener) =>
      listeners.delete(listener),
    purchasePackage: createForbiddenMethod("purchasePackage"),
    purchaseProduct: createForbiddenMethod("purchaseProduct"),
    restorePurchases: createForbiddenMethod("restorePurchases"),
    syncPurchases: createForbiddenMethod("syncPurchases"),
    getOfferings: createForbiddenMethod("getOfferings"),
  };

  return {
    sdk,
    state,
    calls,
    listeners,
    grant: (
      user: string,
      identifier: string,
      grant: Grant = { isActive: true, expirationDateMillis: null },
    ) => {
      const grants = state.grants.get(user) ?? new Map<string, Grant>();

      grants.set(identifier, grant);
      state.grants.set(user, grants);
    },
    emitCustomerInfo: () => {
      for (const listener of [...listeners]) {
        listener(getCustomerInfo());
      }
    },
  };
};
