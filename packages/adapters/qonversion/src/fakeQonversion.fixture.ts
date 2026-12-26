import type { QonversionEntitlementLike } from "src/types/QonversionEntitlementLike";

export type FakeEntitlement = QonversionEntitlementLike & {
  id: string;
  renewState: string;
};

export const fakeQonversion = ({
  qonversionId = "QON_device_1",
}: { qonversionId?: string } = {}) => {
  const state: {
    qonversionId: string;
    identityId: string | null;
    grants: Map<string, Map<string, FakeEntitlement>>;
  } = { qonversionId, identityId: null, grants: new Map() };

  const calls: string[] = [];

  const getUser = () => ({
    qonversionId: state.qonversionId,
    ...(state.identityId === null ? {} : { identityId: state.identityId }),
  });

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const sdk = {
    checkEntitlements: async () => {
      calls.push("checkEntitlements");

      return new Map(
        state.grants.get(state.identityId ?? state.qonversionId) ?? [],
      );
    },
    userInfo: async () => {
      calls.push("userInfo");

      return getUser();
    },
    identify: async (userId: string) => {
      calls.push(`identify ${userId}`);
      state.identityId = userId;

      return getUser();
    },
    logout: () => {
      calls.push("logout");
      state.identityId = null;
    },
    purchaseWithResult: createForbiddenMethod("purchaseWithResult"),
    purchase: createForbiddenMethod("purchase"),
    purchaseProduct: createForbiddenMethod("purchaseProduct"),
    updatePurchase: createForbiddenMethod("updatePurchase"),
    restore: createForbiddenMethod("restore"),
    syncPurchases: createForbiddenMethod("syncPurchases"),
    syncHistoricalData: createForbiddenMethod("syncHistoricalData"),
    setEntitlementsUpdateListener: createForbiddenMethod(
      "setEntitlementsUpdateListener",
    ),
    setDeferredPurchasesListener: createForbiddenMethod(
      "setDeferredPurchasesListener",
    ),
  };

  return {
    sdk,
    state,
    calls,
    grant: (
      subject: string,
      id: string,
      entitlement: Partial<FakeEntitlement> = {},
    ) => {
      const grants =
        state.grants.get(subject) ?? new Map<string, FakeEntitlement>();

      grants.set(id, {
        id,
        isActive: true,
        renewState: "will_renew",
        ...entitlement,
      });
      state.grants.set(subject, grants);
    },
  };
};
