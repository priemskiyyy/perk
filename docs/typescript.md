---
description: "How Perk infers types: entitlement names from the schema, native SDK types from the adapter, the Register interface for the React hooks, and the exported types for status and access."
---

# TypeScript

Perk infers everything from two values: the schema gives the entitlement names, and the adapter gives the native types. You write no type arguments.

## Names from the schema

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import type { EntitlementKey } from "@priemskiyyy/perk";

const schema = {
  premium: entitlement(),
  exports: entitlement({ key: "pro_exports" }),
};

export const perk = new Perk({ adapter, schema });

type Name = EntitlementKey<typeof schema>; // "premium" | "exports"

perk.entitlement("premium");
// @ts-expect-error: "gold" is not declared.
perk.entitlement("gold");
```

A `limit()` has names of its own, and the two never mix:

```ts
import type { LimitKey } from "@priemskiyyy/perk";

const schema = { premium: entitlement(), widgets: limit() };

type Limit = LimitKey<typeof schema>; // "widgets"

perk.limit("widgets").get(); // number | "unlimited" | "unknown"
// @ts-expect-error: "widgets" says how many, not yes or no.
perk.entitlement("widgets");
```

A schema with a limit compiles only over an adapter that knows amounts, such as `http`. Over `revenuecat` it is a type error at `adapter`, not a limit that stays `unknown` for ever.

Only names are typed. Provider keys are plain strings, because the provider decides which ones exist. To check a schema declared on its own, use `satisfies EntitlementSchema`: it keeps the literal names.

## Native types from the adapter

An SDK adapter takes the SDK you pass in, typed structurally, and infers the SDK's own types from it:

```ts
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import Purchases from "react-native-purchases";

const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: { premium: entitlement() },
});

perk.native.get(); // typeof Purchases | null
perk.snapshot.get(); // CustomerInfo | null
perk.entitlement("premium").native.get(); // PurchasesEntitlementInfo | null
```

The adapter package imports nothing from the SDK at runtime; the types come from the value you pass. With Adapty, `perk.snapshot` is the `AdaptyProfile` and an entitlement's `native` is its `AdaptyAccessLevel`.

A custom adapter names them in `createEntitlementAdapter`'s type arguments; see [Writing an adapter](writing-an-adapter.md).

## One Perk type for helpers

`Perk` is generic over the schema and the three native types, and every parameter has a default. A helper that accepts any Perk takes the plain `Perk`, and a typed Perk passes:

```ts
import type { Perk } from "@priemskiyyy/perk";

const logStatus = (perk: Perk) => {
  console.info(perk.status.get().state);
};

logStatus(perk);
```

A helper that needs the names takes `Perk<typeof schema>`.

## The React hooks

The hooks that take a name read the Perk from `PerkProvider`, which cannot carry its type. Register it once, next to the Perk:

```ts
declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
```

Then `useEntitlement("premium")` checks the name, and `useNativeEntitlement("premium")` returns the adapter's record type. Without the registration, names are `string` and native records are `unknown`. Hooks that take a handle need no registration: the handle carries its types.

| Type                          | Is                                                                 |
| ----------------------------- | ------------------------------------------------------------------ |
| `Register`                    | The interface to augment                                           |
| `RegisteredPerk`              | The registered Perk, or `Perk` when nothing is registered          |
| `RegisteredSchema`            | Its schema                                                         |
| `RegisteredKey`               | Its entitlement names                                              |
| `RegisteredLimitKey`          | Its limit names                                                    |
| `RegisteredNativeEntitlement` | The provider's record for one entitlement, as the adapter types it |

## Status and access

`PerkStatus` is a union on `state`, so narrowing reaches the fields each state has:

```ts
import type { PerkStatus } from "@priemskiyyy/perk";

const describeStatus = (status: PerkStatus) => {
  if (status.state === "loading") {
    return `Loading (${status.operation})`;
  }

  if (status.state === "ready") {
    return status.refreshing ? "Refreshing" : "Ready";
  }

  if (status.state === "error") {
    return `Failed: ${status.error.code}`;
  }

  return status.state;
};
```

`EntitlementAccess` is `"unknown" | "granted" | "denied"`, `LimitAmount` is `number | "unlimited"`, and `PerkErrorCode` is the union of every error code. Every public type is exported from `@priemskiyyy/perk`; the [API reference](api.md) lists them.
