# @priemskiyyy/perk-react

React and React Native hooks for [Perk](../core).

```tsx
import { useEntitlement } from "@priemskiyyy/perk-react";

const premium = perk.entitlement("premium");

const PremiumFeature = () => {
  const access = useEntitlement(premium);

  if (access === "unknown") {
    return <Loading />;
  }

  if (access === "denied") {
    return <Upgrade />;
  }

  return <Feature />;
};
```

A hook takes a handle, which needs no provider, or a name, which reads the nearest `PerkProvider`:

```tsx
declare module "@priemskiyyy/perk-react" {
  interface Register {
    perk: typeof perk;
  }
}

<PerkProvider perk={perk}>
  <Application />
</PerkProvider>;

const access = useEntitlement("premium");
```

| Hook                           | Returns                                                          |
| ------------------------------ | ---------------------------------------------------------------- |
| `useEntitlement(source)`       | `unknown`, `granted` or `denied`; skips refresh-only renders     |
| `useLimit(source)`             | A number, `unlimited` or `unknown`; renders only when it changes |
| `useEntitlementStatus(source)` | The Perk's status, shared by every entitlement                   |
| `useNativeEntitlement(source)` | The provider's record for the entitlement, typed by the adapter  |
| `usePerk()`                    | The provider's Perk                                              |
| `usePerkStatus()`              | The provider's Perk status                                       |

`PerkProvider` only publishes the Perk: mounting it starts nothing and unmounting it disposes nothing, so Strict Mode opens no second provider session. Start the Perk where the application boots. On the server and the hydrating render, access and amounts read `unknown` and status reads `idle`, so hydration never mismatches.

Requires React 18.2 or 19 and `@priemskiyyy/perk` 0.1.
