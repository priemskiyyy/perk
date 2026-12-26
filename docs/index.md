---
title: Perk
titleTemplate: Typed entitlement state for TypeScript
description: "Perk makes your entitlement provider's decision typed, synchronous to read, reactive and safe across account switches: every entitlement is unknown, granted or denied."
---

# Perk

**Typed, reactive entitlement state for TypeScript.**

Perk answers one question: what does the current subject have access to, according to your entitlement authority? RevenueCat, Adapty or your own backend decides. Perk makes that decision typed, synchronous to read, reactive, and safe across account switches.

[Get started](getting-started.md) · [Choose a provider](adapters.md) · [API reference](api.md) · [GitHub](https://github.com/priemskiyyy/perk)

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-react
```

## The problem

Checking `customerInfo.entitlements.active.premium` is one line. The cases around it are not: the first read that has not finished, the user who signs out while a read of their account is still in flight, the change event that arrives for someone else, and the failed request that a boolean quietly turns into "not premium". Perk owns those cases, so a component only reads a value.

## Three guarantees

1. **Unknown is never denied.** Every entitlement is `unknown`, `granted` or `denied`. Before the first read, while the subject switches and after a failed first read it is `unknown`, and nothing in Perk turns that into `denied`.
2. **Cached data is never passed off as fresh.** Each accepted snapshot carries the evidence the adapter can prove: where it came from, the provider's timestamp, whether a revalidation is proven and the integrity verdict. A resolved promise is not a network read.
3. **One subject's access never becomes another's.** Switching users clears access before the provider is called, supersedes every read of the previous user, and only the latest requested user reaches the provider. A read of any other subject is rejected.

## One example

::: code-group

```ts [perk.ts]
import { entitlement, Perk } from "@priemskiyyy/perk";
import { revenuecat } from "@priemskiyyy/perk-revenuecat";
import Purchases from "react-native-purchases";

Purchases.configure({ apiKey: REVENUECAT_API_KEY });

export const perk = new Perk({
  adapter: revenuecat({ sdk: Purchases }),
  schema: {
    premium: entitlement(),
    exports: entitlement({ key: "pro_exports" }),
  },
});

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}
```

```tsx [Export.tsx]
import { useEntitlement } from "@priemskiyyy/perk-react";

export const Export = () => {
  const access = useEntitlement("exports");

  if (access === "unknown") {
    return <Spinner />;
  }

  if (access === "denied") {
    return <Upgrade />;
  }

  return <ExportButton />;
};
```

```ts [session.ts]
import { perk } from "./perk";

await perk.start({ identity: user?.id ?? null });

await perk.identity("user_42");
await perk.identity(null);
```

:::

`start` opens the adapter and reads once. `identity` switches the provider's subject: both entitlements are `unknown` from the moment it is called until the new user's snapshot is accepted. The component re-renders only when its entitlement's access changes.

## What Perk does not do

Perk does not do purchases, paywalls, restores, receipt validation, trials, grace periods or renewal logic. Your provider keeps doing those, and access comes only from its own decision. A client-side `granted` is for the user interface: protect server resources on the server, as [Server](server.md) shows.

## Where to go next

- [Getting started](getting-started.md): a working React setup without a provider account.
- [Entitlements](entitlements.md) and [the runtime](runtime.md): the schema, [limits](entitlements.md#limits), handles, status and lifecycle.
- [Identity](identity.md): account switches, anonymous users and what happens when the SDK is switched behind Perk's back.
- [Choose a provider](adapters.md): every adapter, its platform and its identity model.
