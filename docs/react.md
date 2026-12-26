---
description: "Perk's React and React Native hooks: useEntitlement, useLimit, useEntitlementStatus, useNativeEntitlement, usePerk and usePerkStatus, handles or registered names, PerkProvider, Strict Mode and server rendering."
---

# React

`@priemskiyyy/perk-react` binds Perk to React and React Native. It holds no entitlement logic: every hook wraps one of Perk's observables in `useSyncExternalStore`.

```sh
pnpm add @priemskiyyy/perk @priemskiyyy/perk-react
```

It needs React 18.2 or 19.

## Handles or names

Every entitlement hook takes a handle or a name. A handle needs nothing else:

```tsx
import { useEntitlement } from "@priemskiyyy/perk-react";
import { perk } from "./perk";

const premium = perk.entitlement("premium");

export const PremiumBadge = () => {
  const access = useEntitlement(premium);

  if (access !== "granted") {
    return null;
  }

  return <Badge>Premium</Badge>;
};
```

A name reads the Perk from the nearest `PerkProvider`. Register the Perk once, so names are checked and records are typed:

```tsx
import { PerkProvider, useEntitlement } from "@priemskiyyy/perk-react";

declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}

export const Root = () => (
  <PerkProvider perk={perk}>
    <Application />
  </PerkProvider>
);

const Export = () => {
  const access = useEntitlement("exports");

  // ...
};
```

A hook that takes a name throws `INVALID_CONFIGURATION` outside a `PerkProvider`. Pass the handle to use it without one.

## Hooks

| Hook                           | Returns                                                                    | Re-renders when                   |
| ------------------------------ | -------------------------------------------------------------------------- | --------------------------------- |
| `useEntitlement(source)`       | `"unknown"`, `"granted"` or `"denied"`                                     | That entitlement's access changes |
| `useLimit(source)`             | A number, `"unlimited"` or `"unknown"`                                     | That limit's amount changes       |
| `useEntitlementStatus(source)` | The Perk's status, shared by every entitlement                             | The status changes                |
| `useNativeEntitlement(source)` | The provider's record for the entitlement, typed by the adapter, or `null` | The record changes                |
| `usePerk()`                    | The provider's Perk                                                        | The provider gets another Perk    |
| `usePerkStatus()`              | The provider's Perk status                                                 | The status changes                |

`useEntitlement` skips every render that only a read in flight would cause: a refresh starting or ending does not re-render it, and neither does a new snapshot with the same decision. Use `useEntitlementStatus` or `usePerkStatus` where the refresh state matters:

```tsx
const RefreshButton = () => {
  const perk = usePerk();
  const status = usePerkStatus();
  const refreshing = status.state === "ready" && status.refreshing;

  const handleRefreshPress = () => {
    perk.refresh().catch(reportError);
  };

  return (
    <button disabled={refreshing} onClick={handleRefreshPress}>
      Check access again
    </button>
  );
};
```

`useLimit` reads how many a [limit](entitlements.md#limits) allows. Your application knows how many there are:

```tsx
const NewWidget = ({ used }: { used: number }) => {
  const amount = useLimit("widgets");

  if (amount === "unknown") {
    return <Skeleton />;
  }

  if (amount !== "unlimited" && used >= amount) {
    return <Upgrade />;
  }

  return <NewWidgetButton />;
};
```

`useNativeEntitlement` is for provider-specific details, such as a renewal date. Decide access with `useEntitlement`: the record may describe an entitlement the provider no longer grants.

```tsx
const RenewalNote = () => {
  const info = useNativeEntitlement("premium");

  if (info === null || !info.willRenew) {
    return null;
  }

  return <p>Renews automatically</p>;
};
```

With RevenueCat, `info` is a `PurchasesEntitlementInfo`; with Adapty, an `AdaptyAccessLevel`.

## PerkProvider starts nothing

`PerkProvider` only publishes the Perk to the tree below. Mounting it starts nothing and unmounting it disposes nothing, so React Strict Mode's double mount opens no second provider session, and a remount never repeats a read. Start the Perk where the application boots:

```tsx
import { PerkProvider } from "@priemskiyyy/perk-react";
import { createRoot } from "react-dom/client";

perk.start({ identity: session?.user.id ?? null }).catch(reportError);

const root = document.getElementById("root");

if (root !== null) {
  createRoot(root).render(
    <PerkProvider perk={perk}>
      <Application />
    </PerkProvider>,
  );
}
```

Switch users where your authentication state changes, not in render; see [Identity](identity.md#wiring-it-to-sign-in).

## Server rendering and hydration

On the server, and during the render that hydrates server HTML, `useEntitlement` and `useLimit` read `unknown` and the status hooks read `idle`, whatever the Perk holds. Server HTML therefore never contains one user's access, and hydration never mismatches. After hydration, the hooks read the Perk's real state and re-render.

Render a neutral placeholder for `unknown`, so the server HTML and the first client render agree. Decisions that must happen on the server, such as a redirect or a 403, read a per-request Perk outside React; see [Server](server.md).

## Testing components

Render under a `PerkProvider` with `createTestPerk(perk, { premium: "granted" })`, which puts a mock behind your own Perk. [Testing](testing.md#components) shows it.
