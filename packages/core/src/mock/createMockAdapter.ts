import type { AdapterEvidence } from "src/types/AdapterEvidence";
import type { AdapterIdentity } from "src/types/AdapterIdentity";
import type { AdapterReadRequest } from "src/types/AdapterReadRequest";
import type { AdapterSnapshot } from "src/types/AdapterSnapshot";
import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { LimitAmount } from "src/types/LimitAmount";
import { createDeferred } from "src/utils/common/createDeferred";

/** The mock provider's record for one entitlement. */
export type MockEntitlement = {
  key: string;
  access: EntitlementAccess;
  limit?: LimitAmount;
};

/** The mock provider's raw snapshot: its subject and every decision it holds. */
export type MockSnapshot = {
  identity: AdapterIdentity;
  entitlements: Record<string, EntitlementAccess>;
};

/** One read the adapter received. It settles once. */
export type MockRead = {
  request: AdapterReadRequest;
  settled: boolean;
  /** Answers with `snapshot`, or with the provider's state at the time of the call. */
  resolve: (snapshot?: AdapterSnapshot<MockSnapshot, MockEntitlement>) => void;
  reject: (error: unknown) => void;
};

/** One identity switch the adapter received. Resolving it makes `id` the provider's subject. */
export type MockSwitch = {
  id: string | null;
  signal: AbortSignal;
  settled: boolean;
  resolve: () => void;
  reject: (error: unknown) => void;
};

/** One session the adapter opened. `invalidate` is Perk's own, which even a disposed session can still reach. */
export type MockSession = {
  keys: readonly string[];
  disposed: boolean;
  invalidate: () => void;
};

/**
 * A scriptable entitlement provider and the Perk adapter over it. Its state
 * is plain and mutable, like a provider SDK's: set `identity` to switch the
 * subject behind Perk's back, and `entitlements` to change decisions.
 */
export type MockProvider = {
  adapter: EntitlementAdapter<MockProvider, MockSnapshot, MockEntitlement> & {
    readonly limits: true;
  };
  identity: AdapterIdentity;
  entitlements: Map<string, EntitlementAccess>;
  /** How many a key allows. A key with an amount is granted. */
  limits: Map<string, LimitAmount>;
  recheckAt: Map<string, number | null>;
  evidence: AdapterEvidence;
  reads: MockRead[];
  switches: MockSwitch[];
  sessions: MockSession[];
  /** The provider reports a change to every open session. */
  update: () => void;
  /** A snapshot of the provider's current state, for a test to adjust. */
  snapshot: () => AdapterSnapshot<MockSnapshot, MockEntitlement>;
};

export type MockAdapterOptions = {
  identity?: AdapterIdentity;
  /** Decisions by provider key. A key the provider does not hold is `denied`. */
  entitlements?: Record<string, EntitlementAccess>;
  /** Amounts by provider key. A key with an amount is granted, unless `entitlements` decides it. */
  limits?: Record<string, LimitAmount>;
  recheckAt?: Record<string, number | null>;
  evidence?: AdapterEvidence;
  /** Holds reads or switches until the test settles them. */
  manual?: { reads?: boolean; switches?: boolean };
  /** Leaves `identity` out, like a request-bound backend. */
  fixed?: boolean;
};

const UNKNOWN_EVIDENCE: AdapterEvidence = Object.freeze({
  source: "unknown",
  issuedAt: null,
  revalidatedAt: null,
  integrity: "unknown",
});

/**
 * An adversarial provider simulator for tests. Reads and switches answer at
 * once, or wait for the test when they are manual, so every interleaving can
 * be staged: a switch held while reads queue behind it, a snapshot of the
 * wrong subject, a change reported after disposal. Every anonymous subject
 * gets a key of its own, as real providers give them.
 *
 * @example
 * ```ts
 * const mock = createMockAdapter({ entitlements: { premium: "granted" }, manual: { reads: true } });
 * const perk = new Perk({ adapter: mock.adapter, schema: { premium: entitlement() } });
 *
 * const started = perk.start();
 * mock.reads[0]?.resolve();
 * await started;
 * ```
 */
export const createMockAdapter = ({
  identity,
  entitlements = {},
  limits = {},
  recheckAt = {},
  evidence = UNKNOWN_EVIDENCE,
  manual = {},
  fixed = false,
}: MockAdapterOptions = {}): MockProvider => {
  let anonymousSubjects = 0;

  const createAnonymousIdentity = (): AdapterIdentity => {
    anonymousSubjects += 1;

    return { id: null, key: `anonymous-${anonymousSubjects}` };
  };

  const switchTo = (id: string | null) => {
    if (provider.identity.id === id) {
      return;
    }

    provider.identity =
      id === null ? createAnonymousIdentity() : { id, key: id };
  };

  const identify = (id: string | null, { signal }: { signal: AbortSignal }) => {
    if (signal.aborted) {
      return Promise.resolve();
    }

    const { promise, resolve, reject } = createDeferred<void>();

    let settled = false;

    const change: MockSwitch = {
      id,
      signal,
      get settled() {
        return settled;
      },
      resolve: () => {
        if (settled) {
          return;
        }

        settled = true;
        switchTo(id);
        resolve();
      },
      reject: (error) => {
        settled = true;
        reject(error);
      },
    };

    provider.switches.push(change);

    if (manual.switches !== true) {
      change.resolve();
    }

    return promise;
  };

  const adapter: MockProvider["adapter"] = {
    name: "mock",
    limits: true,
    open: ({ keys, invalidate }) => {
      const session: MockSession = { keys, disposed: false, invalidate };

      provider.sessions.push(session);

      return {
        native: provider,
        read: (request) => {
          const deferred =
            createDeferred<AdapterSnapshot<MockSnapshot, MockEntitlement>>();

          let settled = false;

          const read: MockRead = {
            request,
            get settled() {
              return settled;
            },
            resolve: (snapshot = provider.snapshot()) => {
              settled = true;
              deferred.resolve(snapshot);
            },
            reject: (error) => {
              settled = true;
              deferred.reject(error);
            },
          };

          provider.reads.push(read);

          if (manual.reads !== true) {
            read.resolve();
          }

          return deferred.promise;
        },
        ...(fixed ? {} : { identity: identify }),
        dispose: () => {
          session.disposed = true;
        },
      };
    },
  };

  const provider: MockProvider = {
    adapter,
    identity: identity ?? createAnonymousIdentity(),
    entitlements: new Map(Object.entries(entitlements)),
    limits: new Map(Object.entries(limits)),
    recheckAt: new Map(Object.entries(recheckAt)),
    evidence,
    reads: [],
    switches: [],
    sessions: [],
    update: () => {
      for (const session of provider.sessions) {
        if (!session.disposed) {
          session.invalidate();
        }
      }
    },
    snapshot: () => {
      const decisions = new Map(provider.entitlements);
      const amounts = new Map(provider.limits);
      const rechecks = new Map(provider.recheckAt);

      return {
        identity: provider.identity,
        native: {
          identity: provider.identity,
          entitlements: Object.fromEntries(decisions),
        },
        entitlement: (key) => {
          const limit = amounts.get(key);
          const recheckAt = rechecks.get(key) ?? null;

          if (limit === undefined) {
            const access = decisions.get(key) ?? "denied";

            return { access, native: { key, access }, recheckAt };
          }

          const access = decisions.get(key) ?? "granted";

          return { access, native: { key, access, limit }, recheckAt, limit };
        },
        evidence: provider.evidence,
      };
    },
  };

  return provider;
};
