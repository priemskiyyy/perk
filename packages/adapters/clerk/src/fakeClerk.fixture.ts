import type { ClerkClaims } from "src/types/ClerkClaims";

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

export const createToken = (claims: Partial<ClerkClaims>) =>
  [
    encode({ alg: "RS256", typ: "JWT" }),
    encode({
      v: 2,
      sub: "ada",
      sid: "sess_1",
      iat: 1_000,
      exp: 1_060,
      ...claims,
    }),
    "signature",
  ].join(".");

type FakeClerkState = {
  stage: "between" | "in" | "loading" | "out";
  token: string | null;
};

export const fakeClerk = (claims: Partial<ClerkClaims> = {}) => {
  const listeners = new Set<() => void>();
  const calls: string[] = [];

  const state: FakeClerkState = {
    stage: "in",
    token: createToken(claims),
  };

  const createForbiddenMethod = (name: string) => async () => {
    calls.push(name);

    throw new Error(`${name} is not part of reading access.`);
  };

  const session = {
    getToken: async (options: { skipCache: boolean }) => {
      calls.push(`getToken ${JSON.stringify(options)}`);

      return state.token;
    },
  };

  return {
    calls,
    listeners,
    state,
    emit: () => {
      for (const listener of [...listeners]) {
        listener();
      }
    },
    sdk: {
      get session() {
        if (state.stage === "in") {
          return session;
        }

        return state.stage === "out" ? null : undefined;
      },
      addListener: (listener: () => void) => {
        listeners.add(listener);

        return () => {
          listeners.delete(listener);
        };
      },
      signOut: createForbiddenMethod("signOut"),
      setActive: createForbiddenMethod("setActive"),
      __internal_openCheckout: createForbiddenMethod("openCheckout"),
    },
  };
};
