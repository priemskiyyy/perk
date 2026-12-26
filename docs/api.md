---
description: "The complete Perk API: every export of the core, the mock and testing entries, the React binding and the RevenueCat and Adapty adapters, with signatures."
---

# API reference

Every public export, by package. The guides linked from each section have examples.

## `@priemskiyyy/perk`

### `entitlement(options?)`

```ts
function entitlement(options?: { key?: string }): EntitlementDefinition;
```

Declares one entitlement of a schema. `key` is the provider's name for it, when it differs from the name in the schema. [Entitlements](entitlements.md).

### `limit(options?)`

```ts
function limit(options?: { key?: string }): LimitDefinition;
```

Declares how many of something the subject may have. It compiles only over an adapter that declares `limits`. [Limits](entitlements.md#limits).

### `new Perk(options)`

```ts
class Perk<
  TSchema extends EntitlementSchema = EntitlementSchema,
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> {
  constructor(
    options: PerkOptions<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>,
  );

  readonly schema: TSchema;
  status: ObservableValue<PerkStatus>;
  native: ObservableValue<TNative | null>;
  snapshot: ObservableValue<TNativeSnapshot | null>;
  diagnostics: ObservableValue<PerkDiagnostics>;

  start: (options?: { identity?: string | null }) => Promise<void>;
  identity: (id: string | null) => Promise<void>;
  refresh: () => Promise<void>;
  dispose: () => void;

  entitlement<TKey extends EntitlementKey<TSchema>>(
    key: TKey,
  ): PerkEntitlement<TNativeEntitlement>;

  limit<TKey extends LimitKey<TSchema>>(
    key: TKey,
  ): PerkLimit<TNativeEntitlement>;
}

type PerkOptions<
  TSchema extends EntitlementSchema,
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
> = {
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement> &
    ([LimitKey<TSchema>] extends [never] ? unknown : { readonly limits: true });
  schema: TSchema;
  timeout?: number;
  now?: () => number;
};
```

The constructor throws `INVALID_CONFIGURATION` for an empty name or provider key, and for a timeout outside 1 to 2147483647 milliseconds. `entitlement` and `limit` throw it for an undeclared name. `start`, `identity`, `refresh` and `dispose` are bound to the instance. [The runtime](runtime.md), [Identity](identity.md), [Diagnostics](diagnostics.md).

### `PerkEntitlement`

```ts
type PerkEntitlement<TNativeEntitlement = unknown> =
  ObservableValue<EntitlementAccess> & {
    readonly status: ObservableValue<PerkStatus>;
    readonly native: ObservableValue<TNativeEntitlement | null>;
    readonly refresh: () => Promise<void>;
  };
```

The handle `perk.entitlement(name)` returns, the same object for a name every time.

### `PerkLimit`

```ts
type LimitAmount = number | "unlimited";

type PerkLimit<TNativeEntitlement = unknown> = ObservableValue<
  LimitAmount | "unknown"
> & {
  readonly status: ObservableValue<PerkStatus>;
  readonly native: ObservableValue<TNativeEntitlement | null>;
  readonly refresh: () => Promise<void>;
};
```

The handle `perk.limit(name)` returns. It is `0` when the provider denies it, and `"unknown"` when the provider grants it without an amount.

### `ObservableValue`

```ts
type ObservableValue<TValue> = {
  get: () => TValue;
  subscribe: (listener: () => void) => () => void;
};
```

`subscribe` never calls back initially, and a listener receives no payload: it reads `get`.

### `EntitlementAccess`

```ts
type EntitlementAccess = "unknown" | "granted" | "denied";
```

### `PerkStatus`

```ts
type PerkStatus =
  | { readonly state: "idle" }
  | {
      readonly state: "loading";
      readonly operation: "start" | "identity" | "refresh";
    }
  | {
      readonly state: "ready";
      readonly refreshing: boolean;
      readonly evidence: EntitlementEvidence;
    }
  | {
      readonly state: "error";
      readonly error: PerkError;
      readonly evidence: EntitlementEvidence | null;
    }
  | { readonly state: "disposed" };
```

[The runtime](runtime.md#status).

### `EntitlementEvidence`

```ts
type EntitlementEvidence = AdapterEvidence & {
  readonly observedAt: number;
};
```

[Evidence and rechecks](evidence.md).

### `PerkDiagnostics`

```ts
type PerkDiagnostics = {
  readonly adapter: string;
  readonly status: PerkStatus;
  readonly identity: { readonly kind: "identified" | "anonymous" } | null;
  readonly recheckAt: number | null;
  readonly entitlements: readonly {
    readonly name: string;
    readonly key: string;
    readonly access: EntitlementAccess;
    readonly recheckAt: number | null;
  }[];
  readonly limits: readonly {
    readonly name: string;
    readonly key: string;
    readonly limit: LimitAmount | "unknown";
    readonly recheckAt: number | null;
  }[];
};
```

[Diagnostics](diagnostics.md).

### `PerkError`

```ts
class PerkError extends Error {
  readonly code: PerkErrorCode;

  constructor(options: {
    code: PerkErrorCode;
    message: string;
    cause?: unknown;
  });
}

type PerkErrorCode =
  | "INVALID_CONFIGURATION"
  | "NOT_STARTED"
  | "DISPOSED"
  | "UNSUPPORTED"
  | "SUPERSEDED"
  | "TIMEOUT"
  | "OPEN_FAILED"
  | "IDENTITY_FAILED"
  | "READ_FAILED"
  | "IDENTITY_MISMATCH";
```

Its `name` is `"PerkError"`. [Errors and recovery](errors.md).

### Schema types

```ts
type EntitlementDefinition = {
  readonly kind: "entitlement";
  readonly key?: string;
};

type LimitDefinition = {
  readonly kind: "limit";
  readonly key?: string;
};

type EntitlementSchema = Record<
  string,
  EntitlementDefinition | LimitDefinition
>;

type EntitlementKey<TSchema extends EntitlementSchema>; // the names declared with entitlement()
type LimitKey<TSchema extends EntitlementSchema>; // the names declared with limit()
```

### `createEntitlementAdapter(adapter)`

```ts
function createEntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>(
  adapter: EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>,
): EntitlementAdapter<TNative, TNativeSnapshot, TNativeEntitlement>;
```

Wraps a provider mapping with the contract's bookkeeping: `dispose` runs once, and `invalidate` is silent from the moment disposal starts. An adapter with `limits: true` comes back with it in its type. [Writing an adapter](writing-an-adapter.md).

### Adapter contract

```ts
type EntitlementAdapter<
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly name: string;
  readonly limits?: true;
  readonly open: (
    request: AdapterOpenRequest,
  ) => EntitlementSession<TNative, TNativeSnapshot, TNativeEntitlement>;
};

type AdapterOpenRequest = {
  readonly keys: readonly string[];
  readonly invalidate: () => void;
  readonly now: () => number;
};

type EntitlementSession<
  TNative = unknown,
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly native: TNative;
  readonly read: (
    request: AdapterReadRequest,
  ) =>
    | AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>
    | Promise<AdapterSnapshot<TNativeSnapshot, TNativeEntitlement>>;
  readonly identity?: (
    id: string | null,
    options: { readonly signal: AbortSignal },
  ) => void | Promise<void>;
  readonly dispose: () => void;
};

type AdapterReadRequest = {
  readonly mode: "normal" | "refresh";
  readonly signal: AbortSignal;
};

type AdapterSnapshot<
  TNativeSnapshot = unknown,
  TNativeEntitlement = unknown,
> = {
  readonly identity: AdapterIdentity;
  readonly native: TNativeSnapshot;
  readonly entitlement: (key: string) => AdapterEntitlement<TNativeEntitlement>;
  readonly evidence: AdapterEvidence;
};

type AdapterEntitlement<TNativeEntitlement = unknown> = {
  readonly access: EntitlementAccess;
  readonly native: TNativeEntitlement | null;
  readonly recheckAt: number | null;
  readonly limit?: LimitAmount | null;
};

type AdapterIdentity = {
  readonly id: string | null;
  readonly key: string;
};

type AdapterEvidence = {
  readonly source: "cache" | "network" | "device" | "unknown";
  readonly issuedAt: number | null;
  readonly revalidatedAt: number | null;
  readonly integrity: "verified" | "unverified" | "failed" | "unknown";
};
```

[Writing an adapter](writing-an-adapter.md) explains every rule.

## `@priemskiyyy/perk/mock`

```ts
function createTestPerk<
  TSchema extends EntitlementSchema,
  TNative,
  TNativeSnapshot,
  TNativeEntitlement,
>(
  perk: Perk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>,
  access?: TestAccess<TSchema>,
): TestPerk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>;

type TestPerk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement> = {
  perk: Perk<TSchema, TNative, TNativeSnapshot, TNativeEntitlement>;
  change: (access: TestAccess<TSchema>) => void;
  provider: MockProvider;
};

// An access for each entitlement, and an amount or "unknown" for each limit.
type TestAccess<TSchema extends EntitlementSchema>;

function createMockAdapter(options?: MockAdapterOptions): MockProvider;

type MockAdapterOptions = {
  identity?: AdapterIdentity;
  entitlements?: Record<string, EntitlementAccess>;
  limits?: Record<string, LimitAmount>;
  recheckAt?: Record<string, number | null>;
  evidence?: AdapterEvidence;
  manual?: { reads?: boolean; switches?: boolean };
  fixed?: boolean;
};

type MockProvider = {
  adapter: EntitlementAdapter<MockProvider, MockSnapshot, MockEntitlement> & {
    readonly limits: true;
  };
  identity: AdapterIdentity;
  entitlements: Map<string, EntitlementAccess>;
  limits: Map<string, LimitAmount>;
  recheckAt: Map<string, number | null>;
  evidence: AdapterEvidence;
  reads: MockRead[];
  switches: MockSwitch[];
  sessions: MockSession[];
  update: () => void;
  snapshot: () => AdapterSnapshot<MockSnapshot, MockEntitlement>;
};

type MockRead = {
  request: AdapterReadRequest;
  settled: boolean;
  resolve: (snapshot?: AdapterSnapshot<MockSnapshot, MockEntitlement>) => void;
  reject: (error: unknown) => void;
};

type MockSwitch = {
  id: string | null;
  signal: AbortSignal;
  settled: boolean;
  resolve: () => void;
  reject: (error: unknown) => void;
};

type MockSession = {
  keys: readonly string[];
  disposed: boolean;
  invalidate: () => void;
};

type MockSnapshot = {
  identity: AdapterIdentity;
  entitlements: Record<string, EntitlementAccess>;
};

type MockEntitlement = {
  key: string;
  access: EntitlementAccess;
  limit?: LimitAmount;
};
```

[Testing](testing.md#the-mock-adapter).

## `@priemskiyyy/perk/testing`

```ts
function testEntitlementAdapter(
  options: EntitlementAdapterConformanceOptions,
): void;

type EntitlementAdapterConformanceOptions = {
  name: string;
  identity: "managed" | "fixed";
  create: () => EntitlementAdapterFixture | Promise<EntitlementAdapterFixture>;
};

type EntitlementAdapterFixture = {
  adapter: EntitlementAdapter;
  keys: readonly string[];
  provider?: { update: () => void; listeners: () => number };
  cleanup?: () => void | Promise<void>;
};
```

Registers the conformance suite with Vitest; call it at the top level of a test file. [Testing](testing.md#your-own-adapter).

## `@priemskiyyy/perk-react`

```ts
function PerkProvider(props: PerkProviderProps): JSX.Element;

type PerkProviderProps = PropsWithChildren<{ perk: RegisteredPerk }>;

function useEntitlement(
  source: PerkEntitlement<unknown> | RegisteredKey,
): EntitlementAccess;

function useLimit(
  source: PerkLimit<unknown> | RegisteredLimitKey,
): LimitAmount | "unknown";

function useEntitlementStatus(
  source: PerkEntitlement<unknown> | RegisteredKey,
): PerkStatus;

function useNativeEntitlement<TNativeEntitlement>(
  handle: PerkEntitlement<TNativeEntitlement>,
): TNativeEntitlement | null;
function useNativeEntitlement(
  key: RegisteredKey,
): RegisteredNativeEntitlement | null;

function usePerk(): RegisteredPerk;

function usePerkStatus(): PerkStatus;

interface Register {}

type RegisteredPerk = Register extends { perk: infer TPerk extends Perk }
  ? TPerk
  : Perk;
type RegisteredSchema =
  RegisteredPerk extends Perk<infer TSchema> ? TSchema : EntitlementSchema;
type RegisteredKey = EntitlementKey<RegisteredSchema>;
type RegisteredLimitKey = LimitKey<RegisteredSchema>;
type RegisteredNativeEntitlement =
  RegisteredPerk extends Perk<
    EntitlementSchema,
    unknown,
    unknown,
    infer TNativeEntitlement
  >
    ? TNativeEntitlement
    : unknown;
```

A hook that takes a name throws `INVALID_CONFIGURATION` outside a `PerkProvider`. [React](react.md).

## `@priemskiyyy/perk-revenuecat`

```ts
function revenuecat<
  TSdk extends RevenueCatLike<TCustomerInfo>,
  TCustomerInfo extends RevenueCatCustomerInfoLike<TEntitlementInfo>,
  TEntitlementInfo extends RevenueCatEntitlementInfoLike,
>(
  options: RevenueCatAdapterOptions<TSdk, TCustomerInfo, TEntitlementInfo>,
): EntitlementAdapter<TSdk, TCustomerInfo, TEntitlementInfo>;
```

`options.sdk` is the `Purchases` class from `react-native-purchases`. The structural types `RevenueCatLike`, `RevenueCatCustomerInfoLike`, `RevenueCatEntitlementInfoLike` and `RevenueCatAdapterOptions` are exported. [RevenueCat](adapters/revenuecat.md).

## `@priemskiyyy/perk-adapty`

```ts
function adapty<
  TSdk extends AdaptyLike<TProfile>,
  TProfile extends AdaptyProfileLike<TAccessLevel>,
  TAccessLevel extends AdaptyAccessLevelLike,
>(
  options: AdaptyAdapterOptions<TSdk, TProfile, TAccessLevel>,
): EntitlementAdapter<TSdk, TProfile, TAccessLevel>;
```

`options.sdk` is the `adapty` instance from `react-native-adapty`. The structural types `AdaptyLike`, `AdaptyProfileLike`, `AdaptyAccessLevelLike` and `AdaptyAdapterOptions` are exported. [Adapty](adapters/adapty.md).
