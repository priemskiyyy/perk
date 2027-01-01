import type { AdapterIdentity } from "src/types/AdapterIdentity";
import type { AdapterReadRequest } from "src/types/AdapterReadRequest";
import type { EntitlementSession } from "src/types/EntitlementSession";
import type { AcceptedSnapshot } from "src/types/internal/AcceptedSnapshot";
import type { RuntimeState } from "src/types/internal/RuntimeState";
import type { PerkStatus } from "src/types/PerkStatus";
import { assertUnreachable } from "src/utils/common/assertUnreachable";
import { createDeferred } from "src/utils/common/createDeferred";
import type { Deferred } from "src/utils/common/createDeferred";
import { isolate } from "src/utils/common/isolate";
import { toPromise } from "src/utils/common/toPromise";
import { unrefTimer } from "src/utils/common/unrefTimer";
import type { ValueStore } from "src/utils/common/ValueStore";
import { MAX_TIMEOUT } from "src/utils/constants/timeout";
import { createAcceptedSnapshot } from "src/utils/internal/createAcceptedSnapshot";
import { getRecheckAt } from "src/utils/internal/getRecheckAt";
import { toPerkError } from "src/utils/internal/toPerkError";
import { PerkError } from "src/utils/PerkError";

type ReadMode = AdapterReadRequest["mode"];

type Identify = NonNullable<EntitlementSession["identity"]>;

type Binding =
  | { kind: "any" }
  | { kind: "requested"; id: string | null }
  | { kind: "bound"; identity: AdapterIdentity };

type Transition = {
  id: string | null;
  generation: number;
  label: "start" | "identity";
  identify: Identify;
  done: Deferred<void>;
  isWaiting: boolean;
};

type SwitchOperation = {
  kind: "switch";
  generation: number;
  controller: AbortController;
  deadline: ReturnType<typeof setTimeout>;
};

type ReadOperation = {
  kind: "read";
  generation: number;
  mode: ReadMode;
  waiters: Deferred<void>[];
  controller: AbortController;
  deadline: ReturnType<typeof setTimeout>;
};

type PendingRead = { mode: ReadMode; waiters: Deferred<void>[] };

type ConnectionOptions<TNative, TNativeSnapshot, TNativeEntitlement> = {
  name: string;
  session: EntitlementSession<TNative, TNativeSnapshot, TNativeEntitlement>;
  keys: readonly string[];
  store: ValueStore<RuntimeState<TNative, TNativeSnapshot, TNativeEntitlement>>;
  timeout: number;
  now: () => number;
};

const isAcceptedIdentity = (binding: Binding, identity: AdapterIdentity) => {
  if (binding.kind === "any") {
    return true;
  }

  if (binding.kind === "requested") {
    return identity.id === binding.id;
  }

  if (binding.kind === "bound") {
    return (
      identity.key === binding.identity.key &&
      identity.id === binding.identity.id
    );
  }

  return assertUnreachable(binding);
};

const getStrongerMode = (left: ReadMode, right: ReadMode): ReadMode => {
  if (left === "refresh" || right === "refresh") {
    return "refresh";
  }

  return "normal";
};

const isSameStatus = (previous: PerkStatus, next: PerkStatus) => {
  if (previous.state === "loading" && next.state === "loading") {
    return previous.operation === next.operation;
  }

  if (previous.state === "ready" && next.state === "ready") {
    return (
      previous.refreshing === next.refreshing &&
      previous.evidence === next.evidence
    );
  }

  if (previous.state === "error" && next.state === "error") {
    return previous.error === next.error;
  }

  return previous.state === next.state;
};

export class Connection<TNative, TNativeSnapshot, TNativeEntitlement> {
  #name: string;
  #session: EntitlementSession<TNative, TNativeSnapshot, TNativeEntitlement>;
  #identify: Identify | null;
  #keys: readonly string[];
  #store: ValueStore<
    RuntimeState<TNative, TNativeSnapshot, TNativeEntitlement>
  >;
  #timeout: number;
  #now: () => number;
  #generation = 0;
  #binding: Binding = { kind: "any" };
  #transition: Transition | null = null;
  #operation: SwitchOperation | ReadOperation | null = null;
  #pendingRead: PendingRead | null = null;
  #queueDeadline: ReturnType<typeof setTimeout> | undefined = undefined;
  #snapshot: AcceptedSnapshot<TNativeSnapshot, TNativeEntitlement> | null =
    null;
  #error: PerkError | null = null;
  #readLabel: "start" | "refresh" = "start";
  #recheck: ReturnType<typeof setTimeout> | undefined = undefined;
  #closed = false;

  constructor({
    name,
    session,
    keys,
    store,
    timeout,
    now,
  }: ConnectionOptions<TNative, TNativeSnapshot, TNativeEntitlement>) {
    const { identity } = session;

    this.#name = name;
    this.#session = session;
    this.#identify =
      identity === undefined
        ? null
        : (id, options) => identity.call(session, id, options);
    this.#keys = keys;
    this.#store = store;
    this.#timeout = timeout;
    this.#now = now;
  }

  begin({ identity }: { identity?: string | null }): Promise<void> {
    if (identity !== undefined && this.#identify !== null) {
      return this.#switchTo(identity, "start", this.#identify);
    }

    if (identity !== undefined) {
      this.#binding = { kind: "requested", id: identity };
    }

    const done = createDeferred<void>();

    this.#requestRead("normal", done);
    this.#runNext();
    this.#commit();

    return done.promise;
  }

  start({ identity }: { identity?: string | null }): Promise<void> {
    const subjectId = this.#getSubjectId();

    if (identity !== undefined && identity !== subjectId) {
      return Promise.reject(
        new PerkError({
          code: "INVALID_CONFIGURATION",
          message:
            "Perk has already started for another subject. Switch subjects with identity().",
        }),
      );
    }

    if (this.#snapshot !== null) {
      return Promise.resolve();
    }

    const transition = this.#transition;

    if (transition !== null) {
      return transition.done.promise;
    }

    const binding = this.#binding;

    if (
      binding.kind === "requested" &&
      this.#identify !== null &&
      this.#pendingRead === null &&
      this.#getCurrentRead() === null
    ) {
      return this.#switchTo(binding.id, "start", this.#identify);
    }

    return this.#waitForSnapshot();
  }

  identity(id: string | null): Promise<void> {
    const identify = this.#identify;

    if (identify === null) {
      return Promise.reject(
        new PerkError({
          code: "UNSUPPORTED",
          message: `The ${this.#name} adapter cannot switch subjects.`,
        }),
      );
    }

    const transition = this.#transition;

    if (transition !== null && transition.id === id) {
      return transition.done.promise;
    }

    if (this.#snapshot !== null && this.#getSubjectId() === id) {
      return Promise.resolve();
    }

    return this.#switchTo(id, "identity", identify);
  }

  refresh(): Promise<void> {
    const done = createDeferred<void>();
    const read = this.#getCurrentRead();

    if (read?.mode === "refresh" && this.#pendingRead === null) {
      read.waiters.push(done);

      return done.promise;
    }

    this.#requestRead("refresh", done);
    this.#runNext();
    this.#commit();

    return done.promise;
  }

  invalidate() {
    this.#requestRead("normal", null);
    this.#runNext();
    this.#commit();
  }

  close() {
    this.#closed = true;
    this.#generation += 1;
    this.#supersede(
      new PerkError({ code: "DISPOSED", message: "Perk was disposed." }),
    );

    const operation = this.#operation;

    if (operation !== null) {
      this.#releaseOperation(operation);
    }

    clearTimeout(this.#recheck);
    isolate(() => this.#session.dispose());
  }

  #switchTo(
    id: string | null,
    label: Transition["label"],
    identify: Identify,
  ): Promise<void> {
    this.#generation += 1;

    const generation = this.#generation;

    const superseded = new PerkError({
      code: "SUPERSEDED",
      message: "A newer identity switch replaced this operation.",
    });

    this.#binding = { kind: "requested", id };
    this.#snapshot = null;
    clearTimeout(this.#recheck);
    this.#supersede(superseded);

    if (this.#closed) {
      return Promise.reject(
        new PerkError({ code: "DISPOSED", message: "Perk was disposed." }),
      );
    }

    if (generation !== this.#generation) {
      return Promise.reject(superseded);
    }

    const done = createDeferred<void>();

    this.#transition = {
      id,
      generation,
      label,
      identify,
      done,
      isWaiting: true,
    };
    this.#commit();
    this.#runNext();
    this.#commit();

    return done.promise;
  }

  #supersede(error: PerkError) {
    const operation = this.#operation;

    this.#rejectQueue(error);

    if (operation !== null) {
      operation.controller.abort();
    }

    if (operation?.kind === "read") {
      for (const waiter of operation.waiters) {
        waiter.reject(error);
      }
    }
  }

  #rejectQueue(error: PerkError) {
    const transition = this.#transition;
    const pending = this.#pendingRead;

    this.#transition = null;
    this.#pendingRead = null;
    this.#clearQueueDeadline();
    transition?.done.reject(error);

    for (const waiter of pending?.waiters ?? []) {
      waiter.reject(error);
    }
  }

  #failQueue(error: PerkError) {
    this.#rejectQueue(error);
    this.#error = error;
    this.#commit();
  }

  #waitForSnapshot(): Promise<void> {
    const done = createDeferred<void>();
    const read = this.#getCurrentRead();

    if (read !== null) {
      read.waiters.push(done);

      return done.promise;
    }

    this.#requestRead("normal", done);
    this.#runNext();
    this.#commit();

    return done.promise;
  }

  #requestRead(mode: ReadMode, waiter: Deferred<void> | null) {
    const waiters = waiter === null ? [] : [waiter];
    const pending = this.#pendingRead;

    if (pending === null) {
      this.#pendingRead = { mode, waiters };

      return;
    }

    this.#pendingRead = {
      mode: getStrongerMode(pending.mode, mode),
      waiters: [...pending.waiters, ...waiters],
    };
  }

  #runNext() {
    if (this.#operation !== null) {
      this.#startQueueDeadline();

      return;
    }

    this.#clearQueueDeadline();

    const transition = this.#transition;

    if (transition?.isWaiting === true) {
      this.#startSwitch(transition);

      return;
    }

    const pending = this.#pendingRead;

    if (pending !== null) {
      this.#startRead(pending);
    }
  }

  #startSwitch(transition: Transition) {
    const controller = new AbortController();

    const operation: SwitchOperation = {
      kind: "switch",
      generation: transition.generation,
      controller,
      deadline: this.#startDeadline(() => this.#expireSwitch(operation)),
    };

    transition.isWaiting = false;
    this.#operation = operation;
    toPromise(() =>
      transition.identify(transition.id, { signal: controller.signal }),
    ).then(
      () => this.#settleSwitch(operation, null),
      (cause: unknown) =>
        this.#settleSwitch(
          operation,
          toPerkError(
            cause,
            "IDENTITY_FAILED",
            `The ${this.#name} adapter could not switch the provider's subject.`,
          ),
        ),
    );
  }

  #settleSwitch(operation: SwitchOperation, error: PerkError | null) {
    this.#releaseOperation(operation);

    const transition = this.#transition;

    if (transition === null || transition.generation !== operation.generation) {
      this.#runNext();
      this.#commit();

      return;
    }

    if (error !== null) {
      this.#failQueue(error);

      return;
    }

    this.#requestRead("normal", transition.done);
    this.#runNext();
    this.#commit();
  }

  #expireSwitch(operation: SwitchOperation) {
    if (this.#transition?.generation !== operation.generation) {
      return;
    }

    this.#generation += 1;
    this.#failQueue(this.#createTimeoutError());
    operation.controller.abort();
  }

  #startRead(pending: PendingRead) {
    const controller = new AbortController();

    const operation: ReadOperation = {
      kind: "read",
      generation: this.#generation,
      mode: pending.mode,
      waiters: pending.waiters,
      controller,
      deadline: this.#startDeadline(() =>
        this.#settleRead(operation, this.#createTimeoutError()),
      ),
    };

    this.#pendingRead = null;
    this.#operation = operation;
    toPromise(() =>
      this.#session.read({ mode: operation.mode, signal: controller.signal }),
    )
      .then((snapshot) =>
        createAcceptedSnapshot(
          snapshot,
          this.#keys,
          this.#now(),
          this.#snapshot,
        ),
      )
      .then(
        (snapshot) => this.#settleRead(operation, snapshot),
        (cause: unknown) =>
          this.#settleRead(
            operation,
            toPerkError(
              cause,
              "READ_FAILED",
              `The ${this.#name} adapter could not read entitlements.`,
            ),
          ),
      );
  }

  #settleRead(
    operation: ReadOperation,
    result: AcceptedSnapshot<TNativeSnapshot, TNativeEntitlement> | PerkError,
  ) {
    if (this.#operation !== operation) {
      return;
    }

    this.#releaseOperation(operation);

    if (operation.generation !== this.#generation) {
      this.#runNext();
      this.#commit();

      return;
    }

    this.#transition = null;
    this.#readLabel = "refresh";

    if (result instanceof PerkError) {
      this.#failRead(operation, result);

      return;
    }

    if (!isAcceptedIdentity(this.#binding, result.identity)) {
      this.#failRead(
        operation,
        new PerkError({
          code: "IDENTITY_MISMATCH",
          message: `The ${this.#name} adapter read another subject than the one Perk is bound to. Change subjects with perk.identity(), not through the provider SDK.`,
        }),
      );

      return;
    }

    this.#snapshot = result;
    this.#binding = { kind: "bound", identity: result.identity };
    this.#error = null;
    this.#scheduleRecheck(result);

    for (const waiter of operation.waiters) {
      waiter.resolve();
    }

    this.#runNext();
    this.#commit();
  }

  #failRead(operation: ReadOperation, error: PerkError) {
    if (error.code === "IDENTITY_MISMATCH") {
      this.#snapshot = null;
      clearTimeout(this.#recheck);
    }

    this.#error = error;

    for (const waiter of operation.waiters) {
      waiter.reject(error);
    }

    this.#runNext();
    this.#commit();
  }

  #scheduleRecheck(snapshot: AcceptedSnapshot<unknown, unknown>) {
    clearTimeout(this.#recheck);

    const recheckAt = getRecheckAt(snapshot);

    if (recheckAt === null) {
      return;
    }

    this.#recheck = setTimeout(
      () => this.invalidate(),
      Math.min(recheckAt - snapshot.evidence.observedAt, MAX_TIMEOUT),
    );
    unrefTimer(this.#recheck);
  }

  #startDeadline(expire: () => void) {
    const deadline = setTimeout(expire, this.#timeout);

    unrefTimer(deadline);

    return deadline;
  }

  #startQueueDeadline() {
    if (this.#queueDeadline !== undefined) {
      return;
    }

    this.#queueDeadline = this.#startDeadline(() =>
      this.#failQueue(this.#createTimeoutError()),
    );
  }

  #clearQueueDeadline() {
    clearTimeout(this.#queueDeadline);
    this.#queueDeadline = undefined;
  }

  #createTimeoutError() {
    return new PerkError({
      code: "TIMEOUT",
      message: `The ${this.#name} adapter did not answer within ${this.#timeout} ms.`,
    });
  }

  #releaseOperation(operation: SwitchOperation | ReadOperation) {
    clearTimeout(operation.deadline);
    operation.controller.abort();
    this.#operation = null;
  }

  #getSubjectId() {
    const binding = this.#binding;

    if (binding.kind === "requested") {
      return binding.id;
    }

    if (binding.kind === "bound") {
      return binding.identity.id;
    }

    return undefined;
  }

  #getCurrentRead() {
    const operation = this.#operation;

    return operation?.kind === "read" &&
      operation.generation === this.#generation
      ? operation
      : null;
  }

  #isBusy() {
    if (this.#transition !== null || this.#pendingRead !== null) {
      return true;
    }

    return this.#operation?.generation === this.#generation;
  }

  #getStatus(): PerkStatus {
    const snapshot = this.#snapshot;
    const busy = this.#isBusy();

    if (!busy && this.#error !== null) {
      return {
        state: "error",
        error: this.#error,
        evidence: snapshot === null ? null : snapshot.evidence,
      };
    }

    if (snapshot === null) {
      return {
        state: "loading",
        operation:
          this.#transition === null ? this.#readLabel : this.#transition.label,
      };
    }

    return { state: "ready", refreshing: busy, evidence: snapshot.evidence };
  }

  #commit() {
    const previous = this.#store.get();
    const candidate = this.#getStatus();

    const status = isSameStatus(previous.status, candidate)
      ? previous.status
      : Object.freeze(candidate);

    const native = this.#session.native;
    const snapshot = this.#snapshot;

    if (status === previous.status && Object.is(native, previous.native)) {
      return;
    }

    this.#store.set(Object.freeze({ status, native, snapshot }));
  }
}
