import type { AdapterIdentity } from "@priemskiyyy/perk";

import { ACCOUNTS } from "examples/shared/lumen/constants/accounts";
import { ALBUM_LIMITS } from "examples/shared/lumen/constants/albums";
import { NO_STORAGE } from "examples/shared/lumen/constants/noStorage";
import { PLAN_KEYS } from "examples/shared/lumen/constants/plans";
import {
  REQUESTS_LENGTH,
  TRIAL_DURATION,
} from "examples/shared/lumen/constants/runtime";
import type { EntitlementBackend } from "examples/shared/lumen/types/EntitlementBackend";
import type { EntitlementRecord } from "examples/shared/lumen/types/EntitlementRecord";
import type { Grant } from "examples/shared/lumen/types/Grant";
import type { NetworkRequest } from "examples/shared/lumen/types/NetworkRequest";
import type { TextStorage } from "examples/shared/lumen/types/TextStorage";
import { createEventLog } from "examples/shared/lumen/utils/createEventLog";
import { createValueStore } from "examples/shared/lumen/utils/createValueStore";
import { readKeptSession } from "examples/shared/lumen/utils/readKeptSession";
import { wait } from "examples/shared/lumen/utils/wait";

type EntitlementBackendOptions = {
  latency: number;
  storage?: TextStorage;
  now?: () => number;
};

const createPlanGrants = () =>
  new Map<string, Map<string, Grant>>(
    Object.values(ACCOUNTS).map(({ id, plan }) => [
      id,
      new Map(
        PLAN_KEYS[plan].map((key): [string, Grant] => [
          key,
          { source: "plan", expiresAt: null },
        ]),
      ),
    ]),
  );

export const createEntitlementBackend = ({
  latency,
  storage = NO_STORAGE,
  now = Date.now,
}: EntitlementBackendOptions): EntitlementBackend => {
  const requests = createEventLog<NetworkRequest>(REQUESTS_LENGTH);
  const kept = readKeptSession(storage);

  const state = createValueStore({
    latency,
    offline: kept?.offline ?? false,
    failNext: false,
  });

  const grants = createValueStore(createPlanGrants());

  let guests = 0;
  let nextId = 1;

  const createGuest = (): AdapterIdentity => {
    guests += 1;

    return { id: null, key: `guest-${guests}` };
  };

  const getKeptIdentity = (): AdapterIdentity => {
    if (kept === null || kept.account === null) {
      return createGuest();
    }

    return { id: kept.account, key: kept.account };
  };

  const session = createValueStore(getKeptIdentity());

  const keepSession = () => {
    storage.write(
      JSON.stringify({
        account: session.get().id,
        offline: state.get().offline,
      }),
    );
  };

  session.subscribe(keepSession);
  state.subscribe(keepSession);

  const record = (entry: Omit<NetworkRequest, "id" | "at">) => {
    requests.add({ ...entry, id: nextId, at: now() });
    nextId += 1;
  };

  const answer = async (call: NetworkRequest["call"], signal: AbortSignal) => {
    const startedAt = now();
    const subject = session.get().key;

    try {
      await wait(state.get().latency, signal);
    } catch (error) {
      record({
        call,
        subject,
        outcome: "aborted",
        duration: now() - startedAt,
      });

      throw error;
    }

    const current = state.get();

    if (current.offline || current.failNext) {
      state.set({ ...current, failNext: false });
      record({ call, subject, outcome: "failed", duration: now() - startedAt });

      throw new Error("Your API answered 503.");
    }

    record({ call, subject, outcome: "accepted", duration: now() - startedAt });
  };

  const setGrant = (key: string, grant: Grant | null) => {
    const subject = session.get().key;
    const next = new Map(grants.get());
    const held = new Map(next.get(subject));

    if (grant === null) {
      held.delete(key);
    } else {
      held.set(key, grant);
    }

    next.set(subject, held);
    grants.set(next);
  };

  return {
    request: async ({ mode, signal }) => {
      await answer({ kind: "read", mode }, signal);

      const time = now();
      const { key } = session.get();

      const held = new Map(
        [...(grants.get().get(key) ?? [])].filter(
          ([, grant]) => grant.expiresAt === null || grant.expiresAt > time,
        ),
      );

      const pro = held.get("pro");

      const albums: EntitlementRecord = {
        access: "granted",
        recheckAt: pro?.expiresAt ?? null,
        source: pro?.source ?? "plan",
        limit: ALBUM_LIMITS[pro === undefined ? "free" : "pro"],
      };

      return {
        identity: session.get(),
        entitlements: Object.fromEntries([
          ...[...held].map(([name, grant]): [string, EntitlementRecord] => [
            name,
            {
              access: "granted",
              recheckAt: grant.expiresAt,
              source: grant.source,
            },
          ]),
          ["max_albums", albums],
        ]),
        evidence: {
          source: "network",
          issuedAt: time,
          revalidatedAt: null,
          integrity: "unknown",
        },
      };
    },
    identify: async (id, { signal }) => {
      if (session.get().id === id) {
        return;
      }

      await answer({ kind: "switch", to: id ?? "guest" }, signal);

      if (signal.aborted) {
        return;
      }

      session.set(id === null ? createGuest() : { id, key: id });
    },
    requests: requests.log,
    state,
    session,
    grants,
    setLatency: (next) => state.set({ ...state.get(), latency: next }),
    setOffline: (offline) => state.set({ ...state.get(), offline }),
    failNextRequest: () => state.set({ ...state.get(), failNext: true }),
    purchase: (key) => setGrant(key, { source: "purchase", expiresAt: null }),
    startTrial: (key) =>
      setGrant(key, { source: "trial", expiresAt: now() + TRIAL_DURATION }),
    refund: (key) => setGrant(key, null),
    switchBehindPerk: () => {
      const current = session.get();

      session.set(
        current.id === "ada"
          ? { id: "grace", key: "grace" }
          : { id: "ada", key: "ada" },
      );
    },
  };
};
