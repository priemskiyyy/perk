# @priemskiyyy/perk-solid

Solid primitives for [Perk](../core).

```tsx
import { useEntitlement } from "@priemskiyyy/perk-solid";

const premium = perk.entitlement("premium");

const PremiumFeature = () => {
  const access = useEntitlement(premium);

  return (
    <Switch fallback={<Feature />}>
      <Match when={access() === "unknown"}>
        <Loading />
      </Match>
      <Match when={access() === "denied"}>
        <Upgrade />
      </Match>
    </Switch>
  );
};
```

A primitive takes a handle, which needs no provider, or a name, which reads the nearest `PerkProvider`. Either can be a plain value or an accessor, and the primitive follows it when it changes:

```tsx
declare module "@priemskiyyy/perk-solid" {
  interface Register {
    perk: typeof perk;
  }
}

<PerkProvider perk={perk}>
  <Application />
</PerkProvider>;

const access = useEntitlement("premium");
```

| Primitive                      | Returns, as an accessor                                          |
| ------------------------------ | ---------------------------------------------------------------- |
| `useEntitlement(source)`       | `unknown`, `granted` or `denied`; skips refresh-only changes     |
| `useLimit(source)`             | A number, `unlimited` or `unknown`; changes only with the amount |
| `useEntitlementStatus(source)` | The Perk's status, shared by every entitlement                   |
| `useNativeEntitlement(source)` | The provider's record for the entitlement, typed by the adapter  |
| `usePerk()`                    | The provider's Perk                                              |
| `usePerkStatus()`              | The provider's Perk status                                       |

`PerkProvider` only publishes the Perk: mounting it starts nothing and cleaning it up disposes nothing. Start the Perk where the application boots. A new `perk` on the provider re-points every primitive below it.

On the server and until the component is mounted, access and amounts read `unknown`, status reads `idle` and native records read `null`, even for a Perk that already started, and nothing subscribes. Solid claims server markup as it is while hydrating, so a different first value would stay on screen until the next change; reading what the server rendered first keeps hydration exact, like the React binding. The component shows the Perk's state right after it mounts, in the same update.

Primitives run within a reactive owner, such as a component. Without a provider, `usePerk`, `usePerkStatus` and every name throw a `PerkError` with code `INVALID_CONFIGURATION` there and then.

Requires Solid 1.8 and `@priemskiyyy/perk` 0.1.
