import type { AdaptyAccessLevelLike } from "src/types/AdaptyAccessLevelLike";

export type FakeAccessLevel = AdaptyAccessLevelLike & {
  id: string;
  isInGracePeriod: boolean;
};

export type FakeProfile = {
  profileId: string;
  customerUserId?: string;
  accessLevels?: Record<string, FakeAccessLevel>;
};

type ProfileListener = (event: { profile: FakeProfile }) => void;

export const fakeAdaptyCapacitor = () => {
  let profiles = 0;

  const createProfileId = () => {
    profiles += 1;

    return `profile-${profiles}`;
  };

  const state: {
    profileId: string;
    customerUserId: string | null;
    profiles: Map<string, string>;
    accessLevels: Map<string, Map<string, FakeAccessLevel>>;
  } = {
    profileId: createProfileId(),
    customerUserId: null,
    profiles: new Map(),
    accessLevels: new Map(),
  };

  const calls: string[] = [];
  const listeners = new Set<ProfileListener>();

  const getProfile = (): FakeProfile => {
    const levels = state.accessLevels.get(state.profileId);

    return {
      profileId: state.profileId,
      ...(state.customerUserId === null
        ? {}
        : { customerUserId: state.customerUserId }),
      ...(levels === undefined
        ? {}
        : { accessLevels: Object.fromEntries(levels) }),
    };
  };

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const sdk = {
    getProfile: async () => {
      calls.push("getProfile");

      return getProfile();
    },
    identify: async ({ customerUserId }: { customerUserId: string }) => {
      calls.push(`identify ${customerUserId}`);

      const existing = state.profiles.get(customerUserId);

      if (existing !== undefined) {
        state.profileId = existing;
      }

      if (existing === undefined && state.customerUserId !== null) {
        state.profileId = createProfileId();
      }

      state.customerUserId = customerUserId;
      state.profiles.set(customerUserId, state.profileId);
    },
    logout: async () => {
      calls.push("logout");
      state.profileId = createProfileId();
      state.customerUserId = null;
    },
    addListener: async (
      event: "onLatestProfileLoad",
      listener: ProfileListener,
    ) => {
      calls.push(`addListener ${event}`);
      listeners.add(listener);

      return {
        remove: async () => {
          listeners.delete(listener);
        },
      };
    },
    makePurchase: createForbiddenMethod("makePurchase"),
    makePromotedPurchase: createForbiddenMethod("makePromotedPurchase"),
    restorePurchases: createForbiddenMethod("restorePurchases"),
    getFlow: createForbiddenMethod("getFlow"),
    getPaywallProducts: createForbiddenMethod("getPaywallProducts"),
  };

  return {
    sdk,
    state,
    calls,
    listeners,
    grant: (
      profileId: string,
      id: string,
      level: Partial<FakeAccessLevel> = {},
    ) => {
      const levels =
        state.accessLevels.get(profileId) ?? new Map<string, FakeAccessLevel>();

      levels.set(id, { id, isActive: true, isInGracePeriod: false, ...level });
      state.accessLevels.set(profileId, levels);
    },
    emitProfile: () => {
      for (const listener of [...listeners]) {
        listener({ profile: getProfile() });
      }
    },
  };
};
