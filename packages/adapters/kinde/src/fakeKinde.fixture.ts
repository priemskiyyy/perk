import type { KindeEntitlementLike } from "src/types/KindeEntitlementLike";

type FakeSession = { user: string; organization: string };

type FakeState = {
  session: FakeSession | null;
  whileAsking: (() => void) | null;
};

export const fakeKinde = (
  granted: Readonly<Record<string, readonly KindeEntitlementLike[]>> = {},
) => {
  const calls: string[] = [];

  const state: FakeState = {
    session: { user: "kp_ada", organization: "org_1" },
    whileAsking: null,
  };

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  return {
    calls,
    state,
    sdk: {
      getDecodedToken: async () => {
        const { session } = state;

        return session === null ? null : { sub: session.user };
      },
      getCurrentOrganization: async () => state.session?.organization ?? null,
      getEntitlements: async () => {
        const { session } = state;

        calls.push("getEntitlements");

        if (session === null) {
          throw new Error("Authentication token not found.");
        }

        state.whileAsking?.();

        return {
          orgCode: session.organization,
          plans: [{ key: "pro", subscribedOn: "2026-12-01T00:00:00Z" }],
          entitlements: granted[session.organization] ?? [],
        };
      },
      switchOrg: createForbiddenMethod("switchOrg"),
      navigateToKinde: createForbiddenMethod("navigateToKinde"),
      refreshToken: createForbiddenMethod("refreshToken"),
    },
  };
};
