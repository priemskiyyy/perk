import type { AdapterIdentity } from "@priemskiyyy/perk";

import type { HttpEntitlement } from "src/types/HttpEntitlement";
import type { HttpRequest } from "src/types/HttpRequest";

export type FakeEntitlement = HttpEntitlement & { plan: string };

export type FakeSnapshot = {
  identity: AdapterIdentity;
  entitlements: Record<string, FakeEntitlement>;
};

export const fakeBackend = () => {
  let guests = 0;

  const createGuest = (): AdapterIdentity => {
    guests += 1;

    return { id: null, key: `guest-${guests}` };
  };

  const state = {
    identity: createGuest(),
    grants: new Map<string, Map<string, FakeEntitlement>>(),
  };

  const requests: HttpRequest[] = [];

  return {
    state,
    requests,
    request: async (request: HttpRequest): Promise<FakeSnapshot> => {
      requests.push(request);

      return {
        identity: state.identity,
        entitlements: Object.fromEntries(
          state.grants.get(state.identity.key) ?? [],
        ),
      };
    },
    identify: async (
      id: string | null,
      { signal }: { signal: AbortSignal },
    ) => {
      if (state.identity.id === id || signal.aborted) {
        return;
      }

      state.identity = id === null ? createGuest() : { id, key: id };
    },
    grant: (
      subject: string,
      key: string,
      entitlement: Partial<FakeEntitlement> = {},
    ) => {
      const grants =
        state.grants.get(subject) ?? new Map<string, FakeEntitlement>();

      grants.set(key, {
        access: "granted",
        recheckAt: null,
        plan: "pro",
        ...entitlement,
      });
      state.grants.set(subject, grants);
    },
  };
};
