import type { SuperwallSubscriptionStatusLike } from "src/types/SuperwallSubscriptionStatusLike";

const ALIAS_PREFIX = "$SuperwallAlias:";

export const fakeSuperwall = ({
  status = { status: "UNKNOWN" },
}: { status?: SuperwallSubscriptionStatusLike } = {}) => {
  let aliases = 0;

  const createAliasId = () => {
    aliases += 1;

    return `${ALIAS_PREFIX}${aliases}`;
  };

  const state: {
    aliasId: string;
    appUserId: string | null;
    status: SuperwallSubscriptionStatusLike;
  } = { aliasId: createAliasId(), appUserId: null, status };

  const calls: string[] = [];
  const listeners = new Set<() => void>();

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const sdk = {
    getSubscriptionStatus: async () => {
      calls.push("getSubscriptionStatus");

      return state.status;
    },
    getUserAttributes: async () => {
      calls.push("getUserAttributes");

      return {
        aliasId: state.aliasId,
        seed: 42,
        ...(state.appUserId === null ? {} : { appUserId: state.appUserId }),
      };
    },
    identify: async (userId: string) => {
      calls.push(`identify ${userId}`);

      if (state.appUserId === userId) {
        return;
      }

      if (state.appUserId !== null) {
        state.aliasId = createAliasId();
      }

      state.appUserId = userId;
    },
    reset: async () => {
      calls.push("reset");
      state.aliasId = createAliasId();
      state.appUserId = null;
    },
    addListener: (
      event: "subscriptionStatusDidChange",
      listener: () => void,
    ) => {
      calls.push(`addListener ${event}`);
      listeners.add(listener);

      return {
        remove: () => {
          listeners.delete(listener);
        },
      };
    },
    registerPlacement: createForbiddenMethod("registerPlacement"),
    getPresentationResult: createForbiddenMethod("getPresentationResult"),
    purchase: createForbiddenMethod("purchase"),
    restorePurchases: createForbiddenMethod("restorePurchases"),
    setSubscriptionStatus: createForbiddenMethod("setSubscriptionStatus"),
    dismiss: createForbiddenMethod("dismiss"),
  };

  return {
    sdk,
    state,
    calls,
    listeners,
    emitStatusChange: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
};
