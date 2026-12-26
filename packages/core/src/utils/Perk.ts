import type { EntitlementAccess } from "src/types/EntitlementAccess";
import type { EntitlementAdapter } from "src/types/EntitlementAdapter";
import type { EntitlementKey } from "src/types/EntitlementKey";
import type { EntitlementSchema } from "src/types/EntitlementSchema";
import type { EntitlementSession } from "src/types/EntitlementSession";
import type { RuntimeState } from "src/types/internal/RuntimeState";
import type { LimitAmount } from "src/types/LimitAmount";
import type { LimitKey } from "src/types/LimitKey";
import type { ObservableValue } from "src/types/ObservableValue";
import type { PerkDiagnostics } from "src/types/PerkDiagnostics";
import type { PerkEntitlement } from "src/types/PerkEntitlement";
import type { PerkLimit } from "src/types/PerkLimit";
import type { PerkOptions } from "src/types/PerkOptions";
import type { PerkStatus } from "src/types/PerkStatus";
import { isolate } from "src/utils/common/isolate";
import { ValueStore } from "src/utils/common/ValueStore";
import {
  DISPOSED_RUNTIME_STATE,
  IDLE_RUNTIME_STATE,
} from "src/utils/constants/runtime";
import { DEFAULT_TIMEOUT, MAX_TIMEOUT } from "src/utils/constants/timeout";
import { Connection } from "src/utils/internal/Connection";
import { getDiagnostics } from "src/utils/internal/getDiagnostics";
import { getLimitAmount } from "src/utils/internal/getLimitAmount";
import { toPerkError } from "src/utils/internal/toPerkError";
import { PerkError } from "src/utils/PerkError";

type Phase<TNative, TNativeSnapshot, TNativeEntitlement> =
  | { kind: "idle" }
  | { kind: "opening" }
  | {
      kind: "started";
      connection: Connection<TNative, TNativeSnapshot, TNativeEntitlement>;
    }
  | { kind: "disposed" };

type StartOptions = { identity?: string | null };

const createConfigurationError = (message: string) =>
  new PerkError({ code: "INVALID_CONFIGURATION", message });

const createDisposedError = () =>
  new PerkError({ code: "DISPOSED", message: "Perk was disposed." });

const createNotStartedError = () =>
  new PerkError({
    code: "NOT_STARTED",
    message: "Start Perk with perk.start() first.",
  });

const createEmptyIdentityError = () =>
  createConfigurationError(
    "An identity is a nonempty user id, or null for the provider's anonymous subject.",
  );

/**
 * Typed, reactive entitlement state over one entitlement authority. The
 * provider decides access; Perk owns which subject that decision belongs to,
 * when it is read again, and what is known about it.
 *
 * Constructing one is cold: nothing touches the provider until `start()`, and
 * every entitlement is `unknown` until a snapshot is accepted.
 *
 * @example
 * ```ts
 * const perk = new Perk({
 *   adapter: revenuecat({ sdk: Purchases }),
 *   schema: { premium: entitlement(), exports: entitlement({ key: "pro_exports" }) },
 * });
 *
 * await perk.start({ identity: session?.user.id ?? null });
 * perk.entitlement("premium").get(); // "unknown" | "granted" | "denied"
 * ```
 */
export class Perk<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> {
  /**
   * What was declared, by the names of the application.
   *
   * @example
   * ```ts
   * Object.keys(perk.schema); // ["premium", "exports"]
   * ```
   */
  readonly schema: TSchema;

  #adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>;
  #keys: readonly string[];
  #timeout: number;
  #now: () => number;
  #entitlements = new Map<string, PerkEntitlement<TNativeEntitlement>>();
  #limits = new Map<string, PerkLimit<TNativeEntitlement>>();
  #providerKeys = {
    entitlements: new Map<string, string>(),
    limits: new Map<string, string>(),
  };
  #diagnostics = new WeakMap<
    RuntimeState<TNative, TNativeSnapshot, TNativeEntitlement>,
    PerkDiagnostics
  >();
  #store = new ValueStore<
    RuntimeState<TNative, TNativeSnapshot, TNativeEntitlement>
  >(IDLE_RUNTIME_STATE);

  #phase: Phase<TNative, TNativeSnapshot, TNativeEntitlement> = {
    kind: "idle",
  };

  constructor({
    adapter,
    schema,
    timeout = DEFAULT_TIMEOUT,
    now = Date.now,
  }: PerkOptions<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>) {
    if (!Number.isFinite(timeout) || timeout <= 0 || timeout > MAX_TIMEOUT) {
      throw createConfigurationError(
        `The timeout must be between 1 and ${MAX_TIMEOUT} milliseconds.`,
      );
    }

    const keys = new Set<string>();

    for (const [key, definition] of Object.entries(schema)) {
      const providerKey = definition.key ?? key;

      if (key.length === 0 || providerKey.length === 0) {
        throw createConfigurationError(
          "Entitlement and limit names and provider keys must be nonempty.",
        );
      }

      keys.add(providerKey);

      if (definition.kind === "limit") {
        this.#providerKeys.limits.set(key, providerKey);
        this.#limits.set(key, this.#createLimit(providerKey));

        continue;
      }

      this.#providerKeys.entitlements.set(key, providerKey);
      this.#entitlements.set(key, this.#createEntitlement(providerKey));
    }

    this.schema = schema;
    this.#adapter = adapter;
    this.#keys = Object.freeze([...keys]);
    this.#timeout = timeout;
    this.#now = now;
  }

  /**
   * Where the runtime stands, shared by every entitlement. Observing it
   * starts nothing.
   *
   * @example
   * ```ts
   * perk.status.subscribe(() => console.debug(perk.status.get().state));
   * ```
   */
  status: ObservableValue<PerkStatus> = this.#store.select(
    (state) => state.status,
  );

  /**
   * The provider SDK while a session is open, `null` before `start()` and
   * after `dispose()`. Purchases and paywalls belong here; identity changes
   * belong to `perk.identity()`.
   *
   * @example
   * ```ts
   * await perk.native.get()?.restorePurchases();
   * await perk.refresh();
   * ```
   */
  native: ObservableValue<TNative | null> = this.#store.select(
    (state) => state.native,
  );

  /**
   * The provider's raw snapshot behind the accepted access, such as
   * RevenueCat's `CustomerInfo`, for the bound subject only. An identity
   * switch clears it before anything else happens.
   *
   * @example
   * ```ts
   * const customerInfo = perk.snapshot.get();
   * ```
   */
  snapshot: ObservableValue<TNativeSnapshot | null> = this.#store.select(
    (state) => (state.snapshot === null ? null : state.snapshot.native),
  );

  /**
   * What the runtime looks like right now, for an inspector or a log. It
   * names no user and carries no provider payload. Observing it starts
   * nothing.
   *
   * @example
   * ```ts
   * perk.diagnostics.subscribe(() => console.debug(perk.diagnostics.get()));
   * ```
   */
  diagnostics: ObservableValue<PerkDiagnostics> = this.#store.select(
    (state) => {
      const cached = this.#diagnostics.get(state);

      if (cached !== undefined) {
        return cached;
      }

      const diagnostics = getDiagnostics(state, {
        adapter: this.#adapter.name,
        ...this.#providerKeys,
      });

      this.#diagnostics.set(state, diagnostics);

      return diagnostics;
    },
  );

  /**
   * Opens the adapter session and resolves once the first snapshot is
   * accepted. With `identity`, a user id or `null` for the anonymous subject,
   * the provider switches to it first; without it, Perk binds to the subject
   * the provider already has. Calling it again joins the start in progress,
   * retries a switch that failed, or reads again after any other failure; it
   * never switches the provider away from the subject it is on. Configure the
   * provider SDK before it.
   *
   * @example
   * ```ts
   * Purchases.configure({ apiKey });
   * await perk.start({ identity: user?.id ?? null });
   * ```
   */
  start = (options: StartOptions = {}): Promise<void> => {
    const phase = this.#phase;

    if (phase.kind === "disposed") {
      return Promise.reject(createDisposedError());
    }

    if (options.identity === "") {
      return Promise.reject(createEmptyIdentityError());
    }

    if ("identity" in options && options.identity === undefined) {
      return Promise.reject(
        createConfigurationError(
          "Pass a user id, or null for the anonymous subject. Leave identity out to keep the provider's subject.",
        ),
      );
    }

    if (phase.kind === "started") {
      return phase.connection.start(options);
    }

    if (phase.kind === "opening") {
      return Promise.reject(
        createConfigurationError(
          "perk.start() was called while the adapter was opening.",
        ),
      );
    }

    return this.#open(options);
  };

  /**
   * Switches the provider's subject to a user id, or to the anonymous subject
   * with `null`. Every entitlement becomes `unknown` before the provider is
   * called, and the promise resolves once the new subject's snapshot is
   * accepted. Asking for the current subject does nothing, and a newer call
   * supersedes an older one, which rejects with `SUPERSEDED`.
   *
   * @example
   * ```ts
   * await perk.identity("user_42");
   * await perk.identity(null);
   * ```
   */
  identity = (id: string | null): Promise<void> => {
    const phase = this.#phase;

    if (phase.kind === "disposed") {
      return Promise.reject(createDisposedError());
    }

    if (phase.kind !== "started") {
      return Promise.reject(createNotStartedError());
    }

    if (id === "") {
      return Promise.reject(createEmptyIdentityError());
    }

    return phase.connection.identity(id);
  };

  /**
   * Asks the adapter for the strongest revalidation it can provide, and
   * publishes the provider's decision. Concurrent calls share one read. A
   * failure keeps the subject's access and rejects; whether the network was
   * reached is on `status.evidence`.
   *
   * @example
   * ```ts
   * await nativePurchaseFlow();
   * await perk.refresh();
   * ```
   */
  refresh = (): Promise<void> => {
    const phase = this.#phase;

    if (phase.kind === "disposed") {
      return Promise.reject(createDisposedError());
    }

    if (phase.kind !== "started") {
      return Promise.reject(createNotStartedError());
    }

    return phase.connection.refresh();
  };

  /**
   * Releases the adapter session synchronously. Pending promises reject with
   * `DISPOSED` and access becomes `unknown`. The provider SDK stays
   * configured and signed in. Repeated calls do nothing.
   *
   * @example
   * ```ts
   * perk.dispose();
   * ```
   */
  dispose = () => {
    const phase = this.#phase;

    if (phase.kind === "disposed") {
      return;
    }

    this.#phase = { kind: "disposed" };

    if (phase.kind === "started") {
      phase.connection.close();
    }

    this.#store.set(DISPOSED_RUNTIME_STATE);
    this.#store.close();
  };

  /**
   * The handle for one declared entitlement, the same object on every call.
   * Getting it reads nothing from the provider; an undeclared name throws.
   *
   * @example
   * ```ts
   * const premium = perk.entitlement("premium");
   * ```
   */
  entitlement<TKey extends EntitlementKey<TSchema>>(
    key: TKey,
  ): PerkEntitlement<TNativeEntitlement> {
    const handle = this.#entitlements.get(key);

    if (handle === undefined) {
      throw createConfigurationError(
        this.#limits.has(key)
          ? `"${key}" is a limit, and no entitlement: perk.limit("${key}"), or useLimit("${key}").`
          : `Perk has no entitlement named "${key}".`,
      );
    }

    return handle;
  }

  /**
   * The handle for one declared limit, the same object on every call. Getting
   * it reads nothing from the provider; an undeclared name throws.
   *
   * @example
   * ```ts
   * const widgets = perk.limit("widgets");
   * ```
   */
  limit<TKey extends LimitKey<TSchema>>(
    key: TKey,
  ): PerkLimit<TNativeEntitlement> {
    const handle = this.#limits.get(key);

    if (handle === undefined) {
      throw createConfigurationError(
        this.#entitlements.has(key)
          ? `"${key}" is an entitlement, and no limit: perk.entitlement("${key}"), or useEntitlement("${key}").`
          : `Perk has no limit named "${key}".`,
      );
    }

    return handle;
  }

  #open(options: StartOptions): Promise<void> {
    this.#phase = { kind: "opening" };

    let session: EntitlementSession<
      TNative,
      TNativeSnapshot,
      TNativeEntitlement
    >;

    try {
      session = this.#adapter.open({
        keys: this.#keys,
        invalidate: this.#handleInvalidate,
        now: this.#now,
      });
    } catch (cause) {
      const error = toPerkError(
        cause,
        "OPEN_FAILED",
        `The ${this.#adapter.name} adapter could not open a session.`,
      );

      this.#recoverFromOpen(error);

      return Promise.reject(error);
    }

    if (this.#store.get().status.state === "disposed") {
      isolate(() => session.dispose());

      return Promise.reject(createDisposedError());
    }

    const connection = new Connection({
      name: this.#adapter.name,
      session,
      keys: this.#keys,
      store: this.#store,
      timeout: this.#timeout,
      now: this.#now,
    });

    this.#phase = { kind: "started", connection };

    return connection.begin(options);
  }

  #recoverFromOpen(error: PerkError) {
    if (this.#store.get().status.state === "disposed") {
      return;
    }

    this.#phase = { kind: "idle" };
    this.#store.set(
      Object.freeze({
        status: Object.freeze({ state: "error", error, evidence: null }),
        native: null,
        snapshot: null,
      }),
    );
  }

  #handleInvalidate = () => {
    const phase = this.#phase;

    if (phase.kind !== "started") {
      return;
    }

    phase.connection.invalidate();
  };

  #createEntitlement(providerKey: string): PerkEntitlement<TNativeEntitlement> {
    const access = this.#store.select(
      (state): EntitlementAccess =>
        state.snapshot?.entitlements.get(providerKey)?.access ?? "unknown",
    );

    return Object.freeze({
      get: access.get,
      subscribe: access.subscribe,
      ...this.#getShared(providerKey),
    });
  }

  #createLimit(providerKey: string): PerkLimit<TNativeEntitlement> {
    const amount = this.#store.select((state): LimitAmount | "unknown" =>
      getLimitAmount(state.snapshot?.entitlements.get(providerKey)),
    );

    return Object.freeze({
      get: amount.get,
      subscribe: amount.subscribe,
      ...this.#getShared(providerKey),
    });
  }

  #getShared(providerKey: string) {
    return {
      status: this.status,
      native: this.#store.select(
        (state) =>
          state.snapshot?.entitlements.get(providerKey)?.native ?? null,
      ),
      refresh: this.refresh,
    };
  }
}
